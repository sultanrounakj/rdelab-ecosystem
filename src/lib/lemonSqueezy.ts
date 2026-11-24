import { env } from 'cloudflare:workers';
import { Buffer } from 'node:buffer';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSupabaseServiceClient } from './paymentShared';

export const GLOBAL_PAYMENT_PRODUCTS = Object.freeze({
  gems_150: Object.freeze({ id: 'gems_150', kind: 'gems', amountUsdCents: 199, gems: 150, label: '150 Gems' }),
  gems_500: Object.freeze({ id: 'gems_500', kind: 'gems', amountUsdCents: 499, gems: 500, label: '500 Gems' }),
  gems_1200: Object.freeze({ id: 'gems_1200', kind: 'gems', amountUsdCents: 999, gems: 1_200, label: '1200 Gems' }),
  pro_pass_monthly: Object.freeze({ id: 'pro_pass_monthly', kind: 'pro_pass', amountUsdCents: 599, label: 'Pro Pass Monthly' }),
});

export type GlobalPaymentProductId = keyof typeof GLOBAL_PAYMENT_PRODUCTS;

type LemonEnvironmentKey =
  | 'LEMONSQUEEZY_API_KEY'
  | 'LEMONSQUEEZY_STORE_ID'
  | 'LEMONSQUEEZY_WEBHOOK_SECRET'
  | 'LEMONSQUEEZY_VARIANT_GEMS_150'
  | 'LEMONSQUEEZY_VARIANT_GEMS_500'
  | 'LEMONSQUEEZY_VARIANT_GEMS_1200'
  | 'LEMONSQUEEZY_VARIANT_PRO_PASS_MONTHLY';

export class LemonSqueezyRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'LemonSqueezyRequestError';
    this.status = status;
  }
}

function readEnvironmentValue(name: LemonEnvironmentKey) {
  const runtimeValue = env[name];
  if (typeof runtimeValue === 'string' && runtimeValue.trim()) return runtimeValue.trim();
  const developmentValue = import.meta.env[name];
  return typeof developmentValue === 'string' && developmentValue.trim()
    ? developmentValue.trim()
    : '';
}

function variantEnvironmentKey(productId: GlobalPaymentProductId): LemonEnvironmentKey {
  switch (productId) {
    case 'gems_150': return 'LEMONSQUEEZY_VARIANT_GEMS_150';
    case 'gems_500': return 'LEMONSQUEEZY_VARIANT_GEMS_500';
    case 'gems_1200': return 'LEMONSQUEEZY_VARIANT_GEMS_1200';
    case 'pro_pass_monthly': return 'LEMONSQUEEZY_VARIANT_PRO_PASS_MONTHLY';
  }
}

export function getLemonSqueezyConfig(productId?: GlobalPaymentProductId) {
  const apiKey = readEnvironmentValue('LEMONSQUEEZY_API_KEY');
  const storeId = readEnvironmentValue('LEMONSQUEEZY_STORE_ID');
  const webhookSecret = readEnvironmentValue('LEMONSQUEEZY_WEBHOOK_SECRET');
  if (!apiKey || !/^\d+$/.test(storeId)) {
    throw new Error('Lemon Squeezy API credentials are not configured.');
  }
  const variantId = productId ? readEnvironmentValue(variantEnvironmentKey(productId)) : '';
  if (productId && !/^\d+$/.test(variantId)) {
    throw new Error(`Lemon Squeezy variant is not configured for ${productId}.`);
  }
  return { apiKey, storeId, webhookSecret, variantId };
}

export function isGlobalPaymentProductId(value: unknown): value is GlobalPaymentProductId {
  return typeof value === 'string' && Object.hasOwn(GLOBAL_PAYMENT_PRODUCTS, value);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function recordField(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return isRecord(value) ? value : null;
}

export function stringField(record: Record<string, unknown>, key: string) {
  return typeof record[key] === 'string' ? record[key].trim() : '';
}

export function idField(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (typeof value === 'string' && value.trim()) return value.trim();
  return typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : '';
}

export function numberField(record: Record<string, unknown>, key: string) {
  const value = Number(record[key]);
  return Number.isSafeInteger(value) ? value : null;
}

export function verifyLemonSqueezySignature(rawBody: Uint8Array, signature: string, secret: string) {
  if (!/^[\da-f]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBytes = Buffer.from(expected, 'utf8');
  const receivedBytes = Buffer.from(signature.toLowerCase(), 'utf8');
  return expectedBytes.length === receivedBytes.length && timingSafeEqual(expectedBytes, receivedBytes);
}

export async function lemonSqueezyRequest(path: string, config = getLemonSqueezyConfig(), init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(`https://api.lemonsqueezy.com/v1${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.api+json',
        Authorization: `Bearer ${config.apiKey}`,
        ...(init?.body ? { 'Content-Type': 'application/vnd.api+json' } : {}),
        ...init?.headers,
      },
      signal: init?.signal ?? AbortSignal.timeout(12_000),
    });
  } catch {
    throw new LemonSqueezyRequestError('Lemon Squeezy could not be reached.', 502);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new LemonSqueezyRequestError('Lemon Squeezy returned an unreadable response.', response.status || 502);
  }
  if (!response.ok || !isRecord(body)) {
    throw new LemonSqueezyRequestError('Lemon Squeezy could not complete the request.', response.status || 502);
  }
  return body;
}

export async function createLemonSqueezyCheckout(input: {
  productId: GlobalPaymentProductId;
  userId: string;
  userEmail?: string;
  redirectUrl: string;
}) {
  const config = getLemonSqueezyConfig(input.productId);
  const product = GLOBAL_PAYMENT_PRODUCTS[input.productId];
  const variantResponse = await lemonSqueezyRequest(`/variants/${config.variantId}`, config);
  const variant = recordField(recordField(variantResponse, 'data') ?? {}, 'attributes');
  const isSubscription = variant?.is_subscription === true;
  const variantReady = stringField(variant ?? {}, 'status') === 'published'
    && variant?.pay_what_you_want === false
    && (product.kind === 'pro_pass'
      ? isSubscription
        && stringField(variant ?? {}, 'interval') === 'month'
        && numberField(variant ?? {}, 'interval_count') === 1
        && variant?.has_free_trial === false
      : !isSubscription);
  if (!variantReady) {
    throw new LemonSqueezyRequestError('The configured Lemon Squeezy variant does not match this product.', 503);
  }

  const checkoutResponse = await lemonSqueezyRequest('/checkouts', config, {
    method: 'POST',
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          custom_price: product.amountUsdCents,
          product_options: {
            name: product.label,
            description: 'Virtual Gems for in-game boosters and campus upgrades. No cash value or transfer.',
            enabled_variants: [Number(config.variantId)],
            redirect_url: input.redirectUrl,
          },
          checkout_options: {
            discount: false,
            button_color: '#c026d3',
          },
          checkout_data: {
            ...(input.userEmail ? { email: input.userEmail } : {}),
            custom: {
              user_id: input.userId,
              product_id: input.productId,
            },
          },
        },
        relationships: {
          store: { data: { type: 'stores', id: config.storeId } },
          variant: { data: { type: 'variants', id: config.variantId } },
        },
      },
    }),
  });
  const checkout = recordField(checkoutResponse, 'data');
  const attributes = recordField(checkout ?? {}, 'attributes');
  const url = stringField(attributes ?? {}, 'url');
  const storeId = idField(attributes ?? {}, 'store_id');
  const variantId = idField(attributes ?? {}, 'variant_id');
  const customPrice = numberField(attributes ?? {}, 'custom_price');
  let checkoutUrl: URL;
  try {
    checkoutUrl = new URL(url);
  } catch {
    throw new LemonSqueezyRequestError('Lemon Squeezy returned an invalid checkout URL.', 502);
  }
  if (
    checkoutUrl.protocol !== 'https:'
    || !(checkoutUrl.hostname === 'lemonsqueezy.com' || checkoutUrl.hostname.endsWith('.lemonsqueezy.com'))
    || storeId !== config.storeId
    || variantId !== config.variantId
    || customPrice !== product.amountUsdCents
  ) {
    throw new LemonSqueezyRequestError('Lemon Squeezy returned a mismatched checkout.', 502);
  }
  return checkoutUrl.toString();
}

export async function verifyAndSettleGlobalPayment(input: {
  transactionId: string;
  userId: string;
  productId: GlobalPaymentProductId;
  amountUsdCents: number;
  currency: string;
  subscriptionId?: string;
}) {
  const serviceClient = getSupabaseServiceClient();
  const { data, error } = await serviceClient.rpc('settle_global_payment', {
    p_transaction_id: input.transactionId,
    p_user_id: input.userId,
    p_product_id: input.productId,
    p_amount_usd_cents: input.amountUsdCents,
    p_currency: input.currency,
    p_subscription_id: input.subscriptionId ?? null,
  });
  if (error) throw error;
  const settlement = data?.[0];
  if (!settlement) throw new Error('Global payment settlement returned no result.');
  return settlement;
}

export async function registerGlobalSubscription(input: {
  subscriptionId: string;
  userId: string;
  variantId: string;
}) {
  const serviceClient = getSupabaseServiceClient();
  const { error } = await serviceClient.rpc('register_global_subscription', {
    p_subscription_id: input.subscriptionId,
    p_user_id: input.userId,
    p_variant_id: input.variantId,
  });
  if (error) throw error;
}

export async function getGlobalSubscriptionOwner(subscriptionId: string) {
  const serviceClient = getSupabaseServiceClient();
  const { data, error } = await serviceClient
    .from('global_subscription_owners')
    .select('user_id, variant_id')
    .eq('subscription_id', subscriptionId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function verifyGlobalSubscription(
  subscriptionId: string,
  expectedStoreId: string,
  expectedVariantId: string,
) {
  const config = getLemonSqueezyConfig('pro_pass_monthly');
  const response = await lemonSqueezyRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`, config);
  const subscription = recordField(response, 'data');
  const attributes = recordField(subscription ?? {}, 'attributes');
  if (
    stringField(subscription ?? {}, 'type') !== 'subscriptions'
    || idField(subscription ?? {}, 'id') !== subscriptionId
    || idField(attributes ?? {}, 'store_id') !== expectedStoreId
    || idField(attributes ?? {}, 'variant_id') !== expectedVariantId
    || attributes?.is_subscription === false
  ) {
    throw new LemonSqueezyRequestError('Subscription does not match the configured Pro Pass product.', 400);
  }
}
