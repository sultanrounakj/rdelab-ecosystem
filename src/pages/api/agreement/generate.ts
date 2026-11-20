import type { APIRoute } from 'astro';
import { createAgreementAccessToken, hashAgreementAccessToken } from '../../../lib/agreement-access';
import { projectPackages } from '../../../lib/project-packages';
import { getServerClient } from '../../../lib/supabase';

export const prerender = false;

const response = (body: { agreementId: string } | { error: string }, status: number) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length <= maxLength ? text : null;
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 8_192) {
    return response({ error: 'The submitted details are too large. Please shorten them and try again.' }, 413);
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return response({ error: 'Use JSON to submit your agreement details.' }, 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return response({ error: 'Your request could not be read. Please refresh the page and try again.' }, 400);
  }

  if (!isRecord(payload)) {
    return response({ error: 'Please provide valid agreement details.' }, 400);
  }

  const name = readText(payload.name, 120);
  const email = readText(payload.email, 254);
  const company = readText(payload.company, 160);
  const projectTitle = readText(payload.projectTitle, 160);
  const packageId = readText(payload.packageId, 80);
  const selectedPackage = projectPackages.find((item) => item.id === packageId);

  if (
    !name
    || !email
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || company === null
    || !projectTitle
    || !selectedPackage
  ) {
    return response({ error: 'Please check your name, work email, project title, and package selection.' }, 400);
  }

  const agreementId = `RDL-${crypto.randomUUID().replaceAll('-', '').toUpperCase()}`;
  const total = selectedPackage.price;
  const kickoffDeposit = Math.round(total * 0.4 * 100) / 100;
  const client = { name, company, email, phone: '' };
  const project = {
    title: projectTitle,
    packageId: selectedPackage.id,
    packageName: selectedPackage.name,
  };
  const pricing = {
    currency: 'USD',
    basePrice: total,
    taxes: 0,
    total,
    kickoffDeposit,
    depositPercent: 40,
  };
  let accessToken: string;

  try {
    accessToken = createAgreementAccessToken();
    const accessTokenHash = await hashAgreementAccessToken(accessToken);
    const supabase = getServerClient(request, cookies);
    const { error } = await supabase.from('agreements').insert({
      agreement_id: agreementId,
      access_token_hash: accessTokenHash,
      client,
      project,
      pricing,
    });

    if (error) {
      console.error('Failed to store generated agreement:', error);
      return response({ error: 'We could not save your agreement. Please try again shortly.' }, 503);
    }
  } catch (error) {
    console.error('Unable to initialize agreement storage:', error);
    return response({ error: 'Agreement generation is temporarily unavailable. Please try again shortly.' }, 503);
  }

  cookies.set(`agreement_access_${agreementId}`, accessToken, {
    httpOnly: true,
    secure: new URL(request.url).protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60,
  });

  return response({ agreementId }, 201);
};
