import { env as cloudflareEnv } from 'cloudflare:workers';
import type { APIRoute } from 'astro';

export const prerender = false;

const MAX_LEADS = 20;
const MAX_KEYWORD_LENGTH = 100;
const MAX_LOCATION_LENGTH = 160;
const RAPIDAPI_HOST = 'google-maps-extractor2.p.rapidapi.com';

type Lead = {
  company: string;
  website: string | null;
  phone: string | null;
  address: string | null;
  rating: number | null;
  email: string | null;
};

type ApiError = {
  error: string;
  code?: string;
};

function jsonResponse(body: Lead[] | ApiError, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      ...headers,
    },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function readFirstText(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const text = readText(record[key]);
    if (text) return text;
  }
  return '';
}

function readApiKey() {
  const processKey = process.env.RAPIDAPI_KEY;
  if (typeof processKey === 'string' && processKey.trim()) return processKey.trim();

  const runtimeKey = cloudflareEnv.RAPIDAPI_KEY;
  return typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : undefined;
}

function readHunterApiKey() {
  const processKey = process.env.HUNTER_API_KEY;
  if (typeof processKey === 'string' && processKey.trim()) return processKey.trim();

  const runtimeKey = cloudflareEnv.HUNTER_API_KEY;
  return typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : undefined;
}

function readWebsite(value: unknown) {
  const website = readText(value);
  if (!website) return null;

  try {
    const url = new URL(website);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function readWebsiteDomain(website: string | null) {
  if (!website) return null;

  try {
    return new URL(website).hostname.toLowerCase().replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}

async function findHunterEmail(domain: string, apiKey: string): Promise<string | null> {
  const searchUrl = new URL('https://api.hunter.io/v2/domain-search');
  searchUrl.search = new URLSearchParams({
    domain,
    type: 'generic',
    limit: '1',
    api_key: apiKey,
  }).toString();

  let response: Response;
  try {
    response = await fetch(searchUrl, { signal: AbortSignal.timeout(8_000) });
  } catch (error) {
    console.warn('[api/extract-leads] Hunter email lookup failed:', { domain, error });
    return null;
  }

  if (!response.ok) {
    console.warn('[api/extract-leads] Hunter email lookup returned an error:', {
      domain,
      status: response.status,
    });
    return null;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.warn('[api/extract-leads] Hunter email lookup returned invalid JSON:', { domain });
    return null;
  }

  if (!isRecord(body) || !isRecord(body.data) || !Array.isArray(body.data.emails)) {
    return null;
  }

  const emailResult = body.data.emails.find((entry) => (
    isRecord(entry)
    && entry.type === 'generic'
    && typeof entry.value === 'string'
  ));
  if (!isRecord(emailResult)) return null;

  const email = readText(emailResult.value);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

async function enrichLeadsWithHunter(leads: Lead[], apiKey: string): Promise<Lead[]> {
  const enrichedLeads = [...leads];
  const emailLookups = new Map<string, Promise<string | null>>();
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < leads.length) {
      const index = nextIndex;
      nextIndex += 1;
      const lead = leads[index];
      if (!lead) continue;

      const domain = readWebsiteDomain(lead.website);
      if (!domain) {
        enrichedLeads[index] = { ...lead, email: null };
        continue;
      }

      let emailLookup = emailLookups.get(domain);
      if (!emailLookup) {
        emailLookup = findHunterEmail(domain, apiKey);
        emailLookups.set(domain, emailLookup);
      }
      try {
        enrichedLeads[index] = { ...lead, email: await emailLookup };
      } catch (error) {
        console.warn('[api/extract-leads] Hunter enrichment failed; keeping the lead without email:', {
          domain,
          error,
        });
        enrichedLeads[index] = { ...lead, email: null };
      }
    }
  };

  await Promise.all(Array.from(
    { length: Math.min(4, leads.length) },
    () => worker(),
  ));
  return enrichedLeads;
}

function readResults(value: unknown, depth = 0): unknown[] {
  if (Array.isArray(value)) return value;
  if (!isRecord(value) || depth >= 4) return [];

  for (const key of ['data', 'results', 'businesses', 'places', 'items']) {
    const results = readResults(value[key], depth + 1);
    if (results.length) return results;
  }
  return [];
}

function toLead(value: unknown): Lead | null {
  if (!isRecord(value)) return null;

  const company = readFirstText(value, ['company', 'business_name', 'name', 'title']);
  if (!company) return null;

  const ratingValue = value.rating ?? value.stars;
  const parsedRating = typeof ratingValue === 'number'
    ? ratingValue
    : typeof ratingValue === 'string' && ratingValue.trim()
      ? Number(ratingValue)
      : Number.NaN;

  return {
    company,
    website: readWebsite(readFirstText(value, ['website', 'website_url'])),
    phone: readFirstText(value, ['phone', 'phone_number', 'formatted_phone_number']) || null,
    address: readFirstText(value, ['address', 'full_address', 'formatted_address']) || null,
    rating: Number.isFinite(parsedRating)
      ? parsedRating
      : null,
    email: null,
  };
}

export const POST: APIRoute = async ({ request }) => {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Use JSON to search for local businesses.' }, 415);
  }

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return jsonResponse({ error: 'The search request is too large.' }, 413);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload)) {
    return jsonResponse({ error: 'Request body must be an object.' }, 400);
  }

  const keyword = readText(payload.keyword);
  const location = readText(payload.location);
  const enrichEmails = payload.enrichEmails !== false;
  if (
    keyword.length < 2
    || keyword.length > MAX_KEYWORD_LENGTH
    || location.length < 2
    || location.length > MAX_LOCATION_LENGTH
    || /[\u0000-\u001f\u007f]/.test(keyword)
    || /[\u0000-\u001f\u007f]/.test(location)
  ) {
    return jsonResponse({
      error: `Enter a keyword (2-${MAX_KEYWORD_LENGTH} characters) and location (2-${MAX_LOCATION_LENGTH} characters).`,
    }, 400);
  }

  const apiKey = readApiKey();
  if (!apiKey) {
    console.error('[api/extract-leads] RAPIDAPI_KEY is not configured.');
    return jsonResponse({
      error: 'Lead search is not configured yet. Please try again later.',
      code: 'PROVIDER_NOT_CONFIGURED',
    }, 503);
  }

  const searchUrl = new URL(`https://${RAPIDAPI_HOST}/locate_and_search`);
  searchUrl.search = new URLSearchParams({
    query: `${keyword} in ${location}`,
    offset: '0',
    limit: String(MAX_LEADS),
    country: 'us',
    language: 'en',
  }).toString();

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(searchUrl, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return jsonResponse({
        error: 'Lead search took too long. Please try again.',
        code: 'PROVIDER_TIMEOUT',
      }, 504);
    }

    console.error('[api/extract-leads] RapidAPI request failed:', error);
    return jsonResponse({
      error: 'The lead search service could not be reached. Please try again.',
      code: 'PROVIDER_UNAVAILABLE',
    }, 502);
  }

  let responseText: string;
  try {
    responseText = await upstreamResponse.text();
    console.info('[api/extract-leads] Raw RapidAPI response:', responseText);
  } catch (error) {
    console.error('[api/extract-leads] Failed to read the RapidAPI response:', error);
    return jsonResponse({
      error: 'The lead search service returned an unreadable response.',
      code: 'PROVIDER_INVALID_RESPONSE',
    }, 502);
  }

  if (upstreamResponse.status === 429) {
    return jsonResponse({
      error: 'Lead search is busy. Please wait before trying again.',
      code: 'PROVIDER_RATE_LIMITED',
    }, 429, {
      'Retry-After': upstreamResponse.headers.get('retry-after') ?? '30',
    });
  }

  if (!upstreamResponse.ok) {
    console.error('[api/extract-leads] RapidAPI returned an error status:', upstreamResponse.status);
    return jsonResponse({
      error: 'The lead search service could not complete your request.',
      code: 'PROVIDER_REQUEST_FAILED',
    }, 502);
  }

  let providerBody: unknown;
  try {
    providerBody = JSON.parse(responseText);
  } catch {
    console.error('[api/extract-leads] RapidAPI returned invalid JSON.');
    return jsonResponse({
      error: 'The lead search service returned an invalid response.',
      code: 'PROVIDER_INVALID_RESPONSE',
    }, 502);
  }

  if (!isRecord(providerBody) || typeof providerBody.error === 'string') {
    console.error('[api/extract-leads] RapidAPI response contained an error.');
    return jsonResponse({
      error: 'The lead search service could not complete your request.',
      code: 'PROVIDER_REQUEST_FAILED',
    }, 502);
  }

  const leads = readResults(providerBody)
    .map(toLead)
    .filter((lead): lead is Lead => lead !== null)
    .slice(0, MAX_LEADS);

  if (!enrichEmails) {
    return jsonResponse(leads, 200);
  }

  const hunterApiKey = readHunterApiKey();
  if (!hunterApiKey) {
    console.warn('[api/extract-leads] HUNTER_API_KEY is not configured; returning leads without email enrichment.');
    return jsonResponse(leads, 200);
  }

  return jsonResponse(await enrichLeadsWithHunter(leads, hunterApiKey), 200);
};
