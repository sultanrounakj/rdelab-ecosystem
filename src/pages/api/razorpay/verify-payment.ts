import type { APIRoute } from 'astro';
import {
  getRazorpayConfig,
  isRecord,
  isSameOriginRequest,
  RazorpayRequestError,
  stringField,
  verifyAndSettleOrderPayment,
  verifyAndSettleSubscriptionPayment,
  verifyRazorpayHmac,
} from '../../../lib/razorpay';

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
  if (!isSameOriginRequest(request)) return jsonResponse({ error: 'Cross-origin payment verification is not allowed.' }, 403);
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Use JSON to verify a payment.' }, 415);
  }
  if (Number(request.headers.get('content-length')) > 4_000) {
    return jsonResponse({ error: 'Payment verification request is too large.' }, 413);
  }
  if (!locals.user) return jsonResponse({ error: 'Sign in to verify this payment.' }, 401);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Payment response could not be parsed.' }, 400);
  }
  if (!isRecord(payload)) return jsonResponse({ error: 'Payment response is invalid.' }, 400);

  const paymentId = stringField(payload, 'razorpay_payment_id');
  const signature = stringField(payload, 'razorpay_signature');
  const orderId = stringField(payload, 'razorpay_order_id');
  const subscriptionId = stringField(payload, 'razorpay_subscription_id');
  if (!paymentId || !signature || Boolean(orderId) === Boolean(subscriptionId)) {
    return jsonResponse({ error: 'A valid payment response is required.' }, 400);
  }

  let secret: string;
  try {
    secret = getRazorpayConfig().keySecret;
  } catch (error) {
    console.error('Razorpay payment verification is not configured:', error);
    return jsonResponse({ error: 'Payment verification is temporarily unavailable.' }, 503);
  }

  const signingPayload = orderId ? `${orderId}|${paymentId}` : `${paymentId}|${subscriptionId}`;
  if (!verifyRazorpayHmac(signingPayload, signature, secret)) {
    return jsonResponse({ error: 'Payment signature could not be verified.' }, 400);
  }

  try {
    const outcome = orderId
      ? await verifyAndSettleOrderPayment(orderId, paymentId, locals.user.id)
      : await verifyAndSettleSubscriptionPayment(subscriptionId, paymentId, locals.user.id);
    if (outcome.status === 'pending') {
      return jsonResponse({
        status: 'pending',
        message: 'Payment authorization was received. Final settlement will be confirmed by Razorpay.',
      }, 202);
    }

    return jsonResponse({
      status: 'paid',
      productId: outcome.productId,
      alreadyApplied: !outcome.settlement.applied,
      gemsAdded: outcome.settlement.credited_gems,
      gemsBalance: outcome.settlement.gems_balance,
      proExpiresAt: outcome.settlement.pro_expires_at,
    }, 200);
  } catch (error) {
    console.error('Razorpay payment verification or settlement failed:', error);
    if (error instanceof RazorpayRequestError && error.status >= 400 && error.status < 500) {
      return jsonResponse({ error: error.message }, error.status);
    }
    return jsonResponse({ error: 'Payment could not be confirmed yet. Razorpay will retry settlement if needed.' }, 503);
  }
};
