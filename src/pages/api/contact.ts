import type { APIRoute } from 'astro';
import { env as cloudflareEnv } from 'cloudflare:workers';

export const prerender = false;

type ApiResponse =
  | { error: string; code?: string; requestId?: string }
  | { success: true };

const response = (body: ApiResponse, status: number) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function logContactError(context: string, requestId: string, error: unknown) {
  const details = error instanceof Error
    ? { name: error.name, message: error.message, stack: error.stack }
    : error;
  console.error(`[api/contact] ${context}`, { requestId, error: details });
}

function readResendApiKey() {
  const processKey = process.env.RESEND_API_KEY;
  if (typeof processKey === 'string' && processKey.trim()) return processKey.trim();

  const runtimeKey = 'RESEND_API_KEY' in cloudflareEnv
    ? cloudflareEnv.RESEND_API_KEY
    : undefined;
  return typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : undefined;
}

function readTurnstileSecretKey() {
  const processKey = process.env.TURNSTILE_SECRET_KEY;
  if (typeof processKey === 'string' && processKey.trim()) return processKey.trim();

  const runtimeKey = 'TURNSTILE_SECRET_KEY' in cloudflareEnv
    ? cloudflareEnv.TURNSTILE_SECRET_KEY
    : undefined;
  return typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : undefined;
}

export const POST: APIRoute = async ({ request }) => {
  let payload: unknown;
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      payload = await request.json();
    } else if (
      contentType.includes('application/x-www-form-urlencoded')
      || contentType.includes('multipart/form-data')
    ) {
      payload = Object.fromEntries((await request.formData()).entries());
    } else {
      return response({ error: 'Use JSON or form data to submit your request.' }, 415);
    }
  } catch {
    return response({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload)) {
    return response({ error: 'Request body must be an object.' }, 400);
  }

  const name = readText(payload.name);
  const email = readText(payload.email);
  const phone = readText(payload.phone);
  const city = readText(payload.city);
  const industry = readText(payload.industry);
  const company = readText(payload.company);
  const country = readText(payload.country);
  const service = readText(payload.service);
  const budget = readText(payload.budget);
  const submittedMessage = readText(payload.message);
  const turnstileToken = readText(payload['cf-turnstile-response']);
  const hasPageAttribution = Boolean(city || industry);
  const message = submittedMessage || (city && industry
    ? `Quick quote request for ${industry} in ${city}.`
    : '');
  const websiteUrl = readText(payload.website_url);
  const validBudgets = new Set([
    'under-500',
    '500-1500',
    '1500-5000',
    '5000-15000',
    '15000-plus',
    'not-decided',
    'under-1000',
    '1000-5000',
  ]);
  const validServices = new Set([
    'Custom Software',
    'Web App',
    'SaaS',
    'WordPress',
    'WooCommerce',
    'E-Commerce',
    'Headless CMS',
    'Cloud/DevOps',
    'API',
    'Mobile App',
    'UI/UX',
    'SEO',
    'Performance',
    'Security',
    'Product Support',
    'Tech Advisory',
    'Not Sure Yet',
    'Web App Development',
    'AI & Automation',
    'Cloud & DevOps',
    'Lead Generation',
  ]);

  if (
    websiteUrl
    || name.length < 1
    || name.length > 120
    || email.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || (phone.length > 0 && (
      phone.length < 5
      || phone.length > 40
      || !/^[+()\d.\-\sxX]+$/.test(phone)
    ))
    || (hasPageAttribution && (
      !city
      || city.length > 120
      || !industry
      || industry.length > 120
      || phone.length < 5
    ))
    || company.length > 200
    || country.length > 120
    || (service.length > 0 && !validServices.has(service))
    || (budget.length > 0 && !validBudgets.has(budget))
    || message.length < 1
    || message.length > 5000
  ) {
    return response({ error: 'Please provide valid contact details and project information.' }, 400);
  }

  if (!turnstileToken || turnstileToken.length > 2048) {
    return response({
      error: 'Please complete security verification and try again.',
      code: 'TURNSTILE_REQUIRED',
    }, 400);
  }

  const turnstileSecret = readTurnstileSecretKey();
  if (!turnstileSecret) {
    const requestId = crypto.randomUUID();
    console.error('[api/contact] TURNSTILE_SECRET_KEY is not configured', { requestId });
    return response({
      error: `Security verification is not configured. Please try again later. Reference ID: ${requestId}.`,
      code: 'TURNSTILE_NOT_CONFIGURED',
      requestId,
    }, 503);
  }

  try {
    const verificationResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: turnstileSecret,
        response: turnstileToken,
        remoteip: request.headers.get('CF-Connecting-IP') ?? undefined,
      }),
    });
    const verificationBody: unknown = await verificationResponse.json();

    if (!verificationResponse.ok || !isRecord(verificationBody)) {
      const requestId = crypto.randomUUID();
      logContactError('Turnstile verification service returned an invalid response', requestId, {
        status: verificationResponse.status,
        response: verificationBody,
      });
      return response({
        error: `Security verification is temporarily unavailable. Please try again. Reference ID: ${requestId}.`,
        code: 'TURNSTILE_SERVICE_UNAVAILABLE',
        requestId,
      }, 503);
    }

    if (verificationBody.success !== true) {
      return response({
        error: 'Spam detected',
        code: 'TURNSTILE_VERIFICATION_FAILED',
      }, 403);
    }
  } catch (error) {
    const requestId = crypto.randomUUID();
    logContactError('Turnstile verification request failed', requestId, error);
    return response({
      error: `Security verification is temporarily unavailable. Please try again. Reference ID: ${requestId}.`,
      code: 'TURNSTILE_SERVICE_UNAVAILABLE',
      requestId,
    }, 503);
  }

  const apiKey = readResendApiKey();
  if (!apiKey) {
    const requestId = crypto.randomUUID();
    console.error('[api/contact] RESEND_API_KEY is not configured', { requestId });
    return response({
      error: `Contact email is not configured. Please try again later. Reference ID: ${requestId}.`,
      code: 'EMAIL_SERVICE_NOT_CONFIGURED',
      requestId,
    }, 503);
  }

  try {
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Rdelab Website <noreply@rdelab.in>',
        to: ['noreply@rdelab.in'],
        reply_to: email,
        subject: 'New website contact form submission',
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          `Phone: ${phone || 'Not provided'}`,
          `Company: ${company || 'Not provided'}`,
          `Country: ${country || 'Not provided'}`,
          `Service: ${service || 'Not provided'}`,
          `Budget: ${budget || 'Not provided'}`,
          `City: ${city || 'Not specified'}`,
          `Industry: ${industry || 'Not specified'}`,
          '',
          'Message:',
          message,
        ].join('\n'),
      }),
    });
    const responseText = await resendResponse.text();
    let resendBody: unknown = responseText;
    if (responseText) {
      try {
        resendBody = JSON.parse(responseText);
      } catch {
        resendBody = responseText;
      }
    }

    if (!resendResponse.ok) {
      const requestId = crypto.randomUUID();
      logContactError('Resend rejected contact email', requestId, {
        status: resendResponse.status,
        response: resendBody,
      });
      return response({
        error: `We could not send your request. Please try again. Reference ID: ${requestId}.`,
        code: 'EMAIL_DELIVERY_FAILED',
        requestId,
      }, 502);
    }

    return response({ success: true }, 201);
  } catch (error) {
    const requestId = crypto.randomUUID();
    logContactError('Contact email service unavailable', requestId, error);
    return response({
      error: `The contact email service is temporarily unavailable. Please try again. Reference ID: ${requestId}.`,
      code: 'EMAIL_SERVICE_UNAVAILABLE',
      requestId,
    }, 503);
  }
};
