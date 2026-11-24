import type { APIRoute } from 'astro';
import {
  createLemonSqueezyCheckout,
  isGlobalPaymentProductId,
  isRecord,
  LemonSqueezyRequestError,
} from '../../../lib/lemonSqueezy';
import { isSameOriginRequest } from '../../../lib/paymentShared';

export const prerender = false;

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
    },
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  if (!isSameOriginRequest(request)) return jsonResponse({ error: 'Cross-origin checkout requests are not allowed.' }, 403);
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Use JSON to create a checkout.' }, 415);
  }
  if (Number(request.headers.get('content-length')) > 2_000) {
    return jsonResponse({ error: 'Checkout request is too large.' }, 413);
  }
  if (!locals.user) return jsonResponse({ error: 'Sign in before purchasing Gems or Pro Pass.' }, 401);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Checkout request could not be parsed.' }, 400);
  }
  if (!isRecord(payload) || !isGlobalPaymentProductId(payload.productId)) {
    return jsonResponse({ error: 'Choose a valid international Gem pack or Pro Pass plan.' }, 400);
  }

  try {
    const checkoutUrl = await createLemonSqueezyCheckout({
      productId: payload.productId,
      userId: locals.user.id,
      userEmail: locals.user.email ?? undefined,
      redirectUrl: 'https://rdelab.in/store?global=complete',
    });
    return jsonResponse({ checkoutUrl, productId: payload.productId }, 201);
  } catch (error) {
    console.error('Lemon Squeezy checkout creation failed:', error);
    const status = error instanceof LemonSqueezyRequestError && error.status === 503 ? 503 : 502;
    return jsonResponse({ error: 'Global checkout is temporarily unavailable. Please try again.' }, status);
  }
};
