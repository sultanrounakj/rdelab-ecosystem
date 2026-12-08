import { env as cloudflareEnv } from 'cloudflare:workers';
import type { APIRoute } from 'astro';

export const prerender = false;

const MAX_LEADS = 20;
const MAX_KEYWORD_LENGTH = 100;
const MAX_LOCATION_LENGTH = 160;

type Lead = {
  company: string;
  website: string | null;
  phone: string | null;
  address: string | null;
  rating: number | null;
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

function readApiKey() {
  const processKey = process.env.RAPIDAPI_KEY;
  if (typeof processKey === 'string' && processKey.trim()) return processKey.trim();

  const runtimeKey = cloudflareEnv.RAPIDAPI_KEY;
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

function toLead(value: unknown): Lead | null {
  if (!isRecord(value)) return null;

  const company = readText(value.title);
  if (!company) return null;

  return {
    company,
    website: readWebsite(value.website),
    phone: readText(value.phone) || null,
    address: readText(value.address) || null,
    rating: typeof value.rating === 'number' && Number.isFinite(value.rating)
      ? value.rating
      : null,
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

  const searchUrl = new URL('https://serpapi.com/search.json');
  searchUrl.search = new URLSearchParams({
    api_key: apiKey,
    engine: 'google_maps',
    hl: 'en',
    q: `${keyword} in ${location}`,
    type: 'search',
  }).toString();

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(searchUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return jsonResponse({
        error: 'Lead search took too long. Please try again.',
        code: 'PROVIDER_TIMEOUT',
      }, 504);
    }

    console.error('[api/extract-leads] SerpApi request failed:', error);
    return jsonResponse({
      error: 'The lead search service could not be reached. Please try again.',
      code: 'PROVIDER_UNAVAILABLE',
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
    console.error('[api/extract-leads] SerpApi returned an error status:', upstreamResponse.status);
    return jsonResponse({
      error: 'The lead search service could not complete your request.',
      code: 'PROVIDER_REQUEST_FAILED',
    }, 502);
  }

  let providerBody: unknown;
  try {
    providerBody = await upstreamResponse.json();
  } catch {
    console.error('[api/extract-leads] SerpApi returned invalid JSON.');
    return jsonResponse({
      error: 'The lead search service returned an invalid response.',
      code: 'PROVIDER_INVALID_RESPONSE',
    }, 502);
  }

  if (!isRecord(providerBody) || typeof providerBody.error === 'string') {
    console.error('[api/extract-leads] SerpApi response contained an error.');
    return jsonResponse({
      error: 'The lead search service could not complete your request.',
      code: 'PROVIDER_REQUEST_FAILED',
    }, 502);
  }

  const localResults = Array.isArray(providerBody.local_results)
    ? providerBody.local_results
    : [];
  const leads = localResults
    .map(toLead)
    .filter((lead): lead is Lead => lead !== null)
    .slice(0, MAX_LEADS);

  return jsonResponse(leads, 200);
};
