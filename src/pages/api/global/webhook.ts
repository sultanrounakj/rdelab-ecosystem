import type { APIRoute } from 'astro';
import {
  getGlobalSubscriptionOwner,
  getLemonSqueezyConfig,
  GLOBAL_PAYMENT_PRODUCTS,
  idField,
  isGlobalPaymentProductId,
  isRecord,
  LemonSqueezyRequestError,
  numberField,
  recordField,
  registerGlobalSubscription,
  stringField,
  verifyAndSettleGlobalPayment,
  verifyGlobalSubscription,
  verifyLemonSqueezySignature,
} from '../../../lib/lemonSqueezy';

export const prerender = false;

const USER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function userFromCustomData(meta: Record<string, unknown>) {
  const customData = recordField(meta, 'custom_data');
  const userId = stringField(customData ?? {}, 'user_id');
  return USER_ID_PATTERN.test(userId) ? userId : '';
}

function currencyCode(attributes: Record<string, unknown>) {
  const currency = stringField(attributes, 'currency').toUpperCase();
  return /^[A-Z]{3}$/.test(currency) ? currency : '';
}

async function settleGemOrder(
  data: Record<string, unknown>,
  attributes: Record<string, unknown>,
  meta: Record<string, unknown>,
  storeId: string,
) {
  const productId = stringField(recordField(meta, 'custom_data') ?? {}, 'product_id');
  if (!isGlobalPaymentProductId(productId) || GLOBAL_PAYMENT_PRODUCTS[productId].kind !== 'gems') {
    return { settled: false, ignored: true };
  }
  const product = GLOBAL_PAYMENT_PRODUCTS[productId];
  const config = getLemonSqueezyConfig(productId);
  const item = recordField(attributes, 'first_order_item');
  const userId = userFromCustomData(meta);
  const transactionId = idField(attributes, 'identifier') || idField(data, 'id');
  const amountUsdCents = numberField(attributes, 'subtotal_usd');
  const currency = currencyCode(attributes);
  if (
    stringField(data, 'type') !== 'orders'
    || idField(attributes, 'store_id') !== storeId
    || stringField(attributes, 'status') !== 'paid'
    || attributes.refunded === true
    || !userId
    || !transactionId
    || idField(item ?? {}, 'variant_id') !== config.variantId
    || amountUsdCents !== product.amountUsdCents
    || !currency
  ) {
    throw new LemonSqueezyRequestError('Lemon Squeezy order did not match the configured Gem product.', 400);
  }

  const settlement = await verifyAndSettleGlobalPayment({
    transactionId: `order:${transactionId}`,
    userId,
    productId,
    amountUsdCents,
    currency,
  });
  return { settled: true, applied: settlement.applied };
}

export const POST: APIRoute = async ({ request }) => {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 512_000) {
    return jsonResponse({ error: 'Webhook payload is too large.' }, 413);
  }

  let baseConfig: ReturnType<typeof getLemonSqueezyConfig>;
  try {
    baseConfig = getLemonSqueezyConfig();
    if (!baseConfig.webhookSecret) throw new Error('Lemon Squeezy webhook secret is not configured.');
  } catch (error) {
    console.error('Lemon Squeezy webhook is not configured:', error);
    return jsonResponse({ error: 'Webhook is not configured.' }, 503);
  }

  const rawBody = new Uint8Array(await request.arrayBuffer());
  if (rawBody.byteLength > 512_000) return jsonResponse({ error: 'Webhook payload is too large.' }, 413);
  const signature = request.headers.get('x-signature') ?? '';
  if (!verifyLemonSqueezySignature(rawBody, signature, baseConfig.webhookSecret)) {
    return jsonResponse({ error: 'Webhook signature is invalid.' }, 401);
  }

  let webhook: unknown;
  try {
    webhook = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return jsonResponse({ error: 'Webhook payload is invalid JSON.' }, 400);
  }
  if (!isRecord(webhook)) return jsonResponse({ error: 'Webhook payload is invalid.' }, 400);
  const meta = recordField(webhook, 'meta');
  const data = recordField(webhook, 'data');
  if (!meta || !data) return jsonResponse({ error: 'Webhook payload is missing event data.' }, 400);

  const eventName = stringField(meta, 'event_name');
  if (!eventName || request.headers.get('x-event-name') !== eventName) {
    return jsonResponse({ error: 'Webhook event name is invalid.' }, 400);
  }
  const attributes = recordField(data, 'attributes');
  if (!attributes) return jsonResponse({ error: 'Webhook resource is invalid.' }, 400);

  try {
    if (eventName === 'order_created') {
      const result = await settleGemOrder(data, attributes, meta, baseConfig.storeId);
      return jsonResponse({ received: true, ...result }, 200);
    }

    if (eventName === 'subscription_created') {
      const productId = stringField(recordField(meta, 'custom_data') ?? {}, 'product_id');
      if (productId !== 'pro_pass_monthly') {
        return jsonResponse({ received: true, ignored: true }, 200);
      }
      const config = getLemonSqueezyConfig('pro_pass_monthly');
      const userId = userFromCustomData(meta);
      const subscriptionId = idField(data, 'id');
      const variantId = idField(attributes, 'variant_id');
      if (
        stringField(data, 'type') !== 'subscriptions'
        || idField(attributes, 'store_id') !== baseConfig.storeId
        || !userId
        || !subscriptionId
        || variantId !== config.variantId
      ) {
        throw new LemonSqueezyRequestError('Lemon Squeezy subscription did not match the configured Pro Pass.', 400);
      }
      await registerGlobalSubscription({ subscriptionId, userId, variantId });
      return jsonResponse({ received: true, subscriptionRegistered: true }, 200);
    }

    if (eventName === 'subscription_payment_success') {
      if (
        stringField(data, 'type') !== 'subscription-invoices'
        || stringField(attributes, 'status') !== 'paid'
        || idField(attributes, 'store_id') !== baseConfig.storeId
      ) {
        return jsonResponse({ received: true, settled: false }, 200);
      }
      const config = getLemonSqueezyConfig('pro_pass_monthly');
      const subscriptionId = idField(attributes, 'subscription_id');
      const transactionId = idField(data, 'id');
      const amountUsdCents = numberField(attributes, 'subtotal_usd');
      const currency = currencyCode(attributes);
      if (!subscriptionId || !transactionId || !currency) {
        throw new LemonSqueezyRequestError('Lemon Squeezy subscription invoice is incomplete.', 400);
      }

      const owner = await getGlobalSubscriptionOwner(subscriptionId);
      if (!owner) throw new Error('The Lemon Squeezy subscription owner has not arrived yet.');
      if (owner.variant_id !== config.variantId) {
        throw new LemonSqueezyRequestError('Lemon Squeezy subscription owner has a different product variant.', 400);
      }
      const customData = recordField(meta, 'custom_data');
      const eventUserId = stringField(customData ?? {}, 'user_id');
      const eventProductId = stringField(customData ?? {}, 'product_id');
      if (
        (eventUserId && eventUserId !== owner.user_id)
        || (eventProductId && eventProductId !== 'pro_pass_monthly')
      ) {
        throw new LemonSqueezyRequestError('Lemon Squeezy invoice metadata does not match its subscription.', 400);
      }

      await verifyGlobalSubscription(subscriptionId, baseConfig.storeId, config.variantId);
      if (amountUsdCents !== GLOBAL_PAYMENT_PRODUCTS.pro_pass_monthly.amountUsdCents) {
        throw new LemonSqueezyRequestError('Lemon Squeezy invoice amount does not match the Pro Pass plan.', 400);
      }
      const settlement = await verifyAndSettleGlobalPayment({
        transactionId: `invoice:${transactionId}`,
        userId: owner.user_id,
        productId: 'pro_pass_monthly',
        amountUsdCents,
        currency,
        subscriptionId,
      });
      return jsonResponse({ received: true, settled: true, applied: settlement.applied }, 200);
    }

    return jsonResponse({ received: true, ignored: true }, 200);
  } catch (error) {
    console.error('Lemon Squeezy webhook processing failed:', error);
    if (error instanceof LemonSqueezyRequestError && error.status === 400) {
      return jsonResponse({ error: 'Signed payment data did not match the configured product.' }, 400);
    }
    return jsonResponse({ error: 'Webhook processing will be retried.' }, 503);
  }
};
