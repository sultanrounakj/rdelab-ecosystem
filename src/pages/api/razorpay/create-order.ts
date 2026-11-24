import type { APIRoute } from 'astro';
import { randomBytes } from 'node:crypto';
import {
  getRazorpayConfig,
  isPaymentProductId,
  isRecord,
  isSameOriginRequest,
  numberField,
  razorpayRequest,
  recordField,
  stringField,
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
  if (!isRecord(payload) || !isPaymentProductId(payload.productId)) {
    return jsonResponse({ error: 'Choose a valid Gems pack or Pro Pass plan.' }, 400);
  }

  let config: ReturnType<typeof getRazorpayConfig>;
  try {
    config = getRazorpayConfig();
  } catch (error) {
    console.error('Razorpay checkout is not configured:', error);
    return jsonResponse({ error: 'Checkout is temporarily unavailable.' }, 503);
  }

  const { productId } = payload;
  const user = locals.user;
  try {
    if (productId === 'pro_pass_monthly') {
      if (!config.proPassPlanId) {
        console.error('Razorpay Pro Pass plan ID is not configured.');
        return jsonResponse({ error: 'The monthly Pro Pass plan is not configured yet.' }, 503);
      }

      const plan = await razorpayRequest(`/plans/${encodeURIComponent(config.proPassPlanId)}`, config);
      const item = recordField(plan, 'item');
      if (
        stringField(plan, 'period') !== 'monthly'
        || numberField(plan, 'interval') !== 1
        || numberField(item ?? {}, 'amount') !== 19_900
        || stringField(item ?? {}, 'currency') !== 'INR'
      ) {
        console.error('Configured Razorpay Pro Pass plan must be ₹199 per month.');
        return jsonResponse({ error: 'The monthly Pro Pass plan is misconfigured.' }, 503);
      }

      const subscription = await razorpayRequest('/subscriptions', config, {
        method: 'POST',
        body: JSON.stringify({
          plan_id: config.proPassPlanId,
          total_count: 120,
          quantity: 1,
          customer_notify: true,
          notes: {
            user_id: user.id,
            product_id: productId,
          },
        }),
      });
      const subscriptionId = stringField(subscription, 'id');
      if (!subscriptionId) throw new Error('Razorpay did not return a subscription ID.');
      return jsonResponse({
        keyId: config.keyId,
        productId,
        amount: 19_900,
        currency: 'INR',
        subscriptionId,
      }, 201);
    }

    const products = {
      gems_150: { amount: 4_900, gems: 150, label: '150 Gems' },
      gems_500: { amount: 14_900, gems: 500, label: '500 Gems' },
      gems_1200: { amount: 29_900, gems: 1_200, label: '1200 Gems' },
    } as const;
    const product = products[productId];
    const receipt = `gem_${user.id.slice(0, 8)}_${randomBytes(8).toString('hex')}`;
    const order = await razorpayRequest('/orders', config, {
      method: 'POST',
      body: JSON.stringify({
        amount: product.amount,
        currency: 'INR',
        receipt,
        partial_payment: false,
        notes: {
          user_id: user.id,
          product_id: productId,
        },
      }),
    });
    const orderId = stringField(order, 'id');
    if (!orderId) throw new Error('Razorpay did not return an order ID.');
    return jsonResponse({
      keyId: config.keyId,
      productId,
      productName: product.label,
      amount: product.amount,
      currency: 'INR',
      orderId,
    }, 201);
  } catch (error) {
    console.error('Razorpay checkout session creation failed:', error);
    return jsonResponse({ error: 'Could not start checkout. Please try again.' }, 502);
  }
};
