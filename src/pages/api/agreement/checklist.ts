import type { APIRoute } from 'astro';
import { hashAgreementAccessToken } from '../../../lib/agreement-access';
import { getServerClient } from '../../../lib/supabase';
import { POST as submitRequirements } from '../agreement';

export const prerender = false;

const response = (body: { error: string }, status: number) => new Response(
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

export const POST: APIRoute = async (context) => {
  const { request, cookies } = context;
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 64_000) {
    return response({ error: 'The checklist is too large to submit. Please shorten your notes and try again.' }, 413);
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return response({ error: 'Use JSON to submit your requirements.' }, 415);
  }

  let payload: unknown;
  try {
    payload = await request.clone().json();
  } catch {
    return response({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload) || !isRecord(payload.agreement)) {
    return response({ error: 'Agreement details are required.' }, 400);
  }

  const agreementId = payload.agreement.agreementId;
  if (typeof agreementId !== 'string' || !/^RDL-[A-F0-9]{32}$/.test(agreementId)) {
    return response({ error: 'Please generate a new agreement before submitting the checklist.' }, 400);
  }

  const accessToken = cookies.get(`agreement_access_${agreementId}`)?.value;
  if (!accessToken) {
    return response({ error: 'This agreement link has expired. Generate a new agreement to continue.' }, 401);
  }

  let supabase: ReturnType<typeof getServerClient>;
  try {
    supabase = getServerClient(request, cookies);
  } catch (error) {
    console.error('Unable to initialize checklist verification:', error);
    return response({ error: 'Checklist submission is temporarily unavailable. Please try again shortly.' }, 503);
  }

  try {
    const { data, error } = await supabase.rpc('get_agreement_for_access', {
      p_agreement_id: agreementId,
      p_access_token_hash: await hashAgreementAccessToken(accessToken),
    });

    if (error) {
      console.error('Checklist agreement verification failed:', error);
      return response({ error: 'We could not verify this agreement. Please reload it and try again.' }, 503);
    }

    const storedAgreement = data[0];
    if (!storedAgreement) {
      return response({ error: 'This agreement was not found. Generate a new estimate to continue.' }, 404);
    }

    const submittedProject = payload.agreement.project;
    const submittedPricing = payload.agreement.pricing;
    if (!isRecord(submittedProject) || !isRecord(submittedPricing)) {
      return response({ error: 'Agreement details are incomplete.' }, 400);
    }

    const storedProject = isRecord(storedAgreement.project) ? storedAgreement.project : null;
    const storedPricing = isRecord(storedAgreement.pricing) ? storedAgreement.pricing : null;
    if (
      !storedProject
      || !storedPricing
      || submittedProject.packageId !== storedProject.packageId
      || submittedProject.packageName !== storedProject.packageName
      || submittedPricing.currency !== storedPricing.currency
      || submittedPricing.basePrice !== storedPricing.basePrice
      || submittedPricing.taxes !== storedPricing.taxes
      || submittedPricing.total !== storedPricing.total
      || submittedPricing.kickoffDeposit !== storedPricing.kickoffDeposit
      || submittedPricing.depositPercent !== storedPricing.depositPercent
    ) {
      return response({ error: 'This estimate no longer matches the saved agreement. Please reload the page.' }, 400);
    }
  } catch (error) {
    console.error('Checklist agreement verification request failed:', error);
    return response({ error: 'We could not verify this agreement. Please try again shortly.' }, 503);
  }

  return submitRequirements(context);
};
