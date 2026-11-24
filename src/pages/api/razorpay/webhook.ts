import type { APIRoute } from 'astro';
import {
  getRazorpayWebhookSecret,
  isRecord,
  RazorpayRequestError,
  recordField,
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
      'Cache-Control': 'no-store',
    },
  });
}

function getEntity(payload: Record<string, unknown>, name: string) {
  const wrapper = recordField(payload, name);
  return wrapper ? recordField(wrapper, 'entity') : null;
}

export const POST: APIRoute = async ({ request }) => {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 512_000) {
    return jsonResponse({ error: 'Webhook payload is too large.' }, 413);
  }

  let webhookSecret: string;
  try {
    webhookSecret = getRazorpayWebhookSecret();
  } catch (error) {
    console.error('Razorpay webhook is not configured:', error);
    return jsonResponse({ error: 'Webhook is not configured.' }, 503);
  }

  const signature = request.headers.get('x-razorpay-signature') ?? '';
  const rawBody = new Uint8Array(await request.arrayBuffer());
  if (rawBody.byteLength > 512_000) return jsonResponse({ error: 'Webhook payload is too large.' }, 413);
  if (!verifyRazorpayHmac(rawBody, signature, webhookSecret)) {
    return jsonResponse({ error: 'Webhook signature is invalid.' }, 401);
  }

  let eventPayload: unknown;
  try {
    eventPayload = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return jsonResponse({ error: 'Webhook payload is invalid JSON.' }, 400);
  }
  if (!isRecord(eventPayload)) return jsonResponse({ error: 'Webhook payload is invalid.' }, 400);

  const eventName = stringField(eventPayload, 'event');
  const payload = recordField(eventPayload, 'payload');
  if (!payload) return jsonResponse({ error: 'Webhook payload has no event data.' }, 400);

  try {
    if (eventName === 'payment.captured') {
      const payment = getEntity(payload, 'payment');
      if (!payment || stringField(payment, 'status') !== 'captured') {
        return jsonResponse({ received: true, settled: false }, 200);
      }

      const paymentId = stringField(payment, 'id');
      const subscriptionId = stringField(payment, 'subscription_id');
      if (subscriptionId) {
        const outcome = await verifyAndSettleSubscriptionPayment(subscriptionId, paymentId);
        return jsonResponse({ received: true, settled: outcome.status === 'paid' }, 200);
      }

      const orderId = stringField(payment, 'order_id');
      if (!orderId || !paymentId) return jsonResponse({ received: true, settled: false }, 200);
      const outcome = await verifyAndSettleOrderPayment(orderId, paymentId);
      return jsonResponse({ received: true, settled: outcome.status === 'paid' }, 200);
    }

    if ([
      'subscription.authenticated',
      'subscription.activated',
      'subscription.charged',
    ].includes(eventName)) {
      const subscription = getEntity(payload, 'subscription');
      const payment = getEntity(payload, 'payment');
      const subscriptionId = stringField(subscription ?? {}, 'id');
      const paymentId = stringField(payment ?? {}, 'id');
      if (
        !subscriptionId
        || !paymentId
        || stringField(payment ?? {}, 'status') !== 'captured'
      ) {
        return jsonResponse({ received: true, settled: false }, 200);
      }
      const outcome = await verifyAndSettleSubscriptionPayment(subscriptionId, paymentId);
      return jsonResponse({ received: true, settled: outcome.status === 'paid' }, 200);
    }

    return jsonResponse({ received: true, ignored: true }, 200);
  } catch (error) {
    console.error('Razorpay webhook settlement failed:', error);
    if (error instanceof RazorpayRequestError && error.status >= 400 && error.status < 500) {
      return jsonResponse({ received: true, settled: false, ignored: true }, 200);
    }
    return jsonResponse({ error: 'Webhook settlement will be retried.' }, 503);
  }
};
