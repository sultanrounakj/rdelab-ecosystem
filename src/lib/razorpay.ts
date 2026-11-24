import { env } from 'cloudflare:workers';
import { Buffer } from 'node:buffer';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSupabaseServiceClient } from './paymentShared';

export { isSameOriginRequest } from './paymentShared';

export const PAYMENT_PRODUCTS = Object.freeze({
  gems_150: Object.freeze({ id: 'gems_150', kind: 'gems', amountPaise: 4_900, gems: 150, label: '150 Gems' }),
  gems_500: Object.freeze({ id: 'gems_500', kind: 'gems', amountPaise: 14_900, gems: 500, label: '500 Gems' }),
  gems_1200: Object.freeze({ id: 'gems_1200', kind: 'gems', amountPaise: 29_900, gems: 1_200, label: '1200 Gems' }),
  pro_pass_monthly: Object.freeze({ id: 'pro_pass_monthly', kind: 'pro_pass', amountPaise: 19_900, label: 'Pro Pass Monthly' }),
});

export type PaymentProductId = keyof typeof PAYMENT_PRODUCTS;

type EnvironmentKey =
  | 'RAZORPAY_KEY_ID'
  | 'RAZORPAY_KEY_SECRET'
  | 'RAZORPAY_WEBHOOK_SECRET'
  | 'RAZORPAY_PRO_PASS_PLAN_ID';

export type RazorpayConfig = {
  keyId: string;
  keySecret: string;
  proPassPlanId: string;
};

export class RazorpayRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'RazorpayRequestError';
    this.status = status;
  }
}

function readEnvironmentValue(name: EnvironmentKey) {
  const runtimeValue = env[name];
  if (typeof runtimeValue === 'string' && runtimeValue.trim()) return runtimeValue.trim();
  const developmentValue = import.meta.env[name];
  return typeof developmentValue === 'string' && developmentValue.trim()
    ? developmentValue.trim()
    : '';
}

export function getRazorpayConfig(): RazorpayConfig {
  const keyId = readEnvironmentValue('RAZORPAY_KEY_ID');
  const keySecret = readEnvironmentValue('RAZORPAY_KEY_SECRET');
  if (!keyId || !keySecret) throw new Error('Razorpay API credentials are not configured.');
  return {
    keyId,
    keySecret,
    proPassPlanId: readEnvironmentValue('RAZORPAY_PRO_PASS_PLAN_ID'),
  };
}

export function getRazorpayWebhookSecret() {
  const secret = readEnvironmentValue('RAZORPAY_WEBHOOK_SECRET');
  if (!secret) throw new Error('Razorpay webhook secret is not configured.');
  return secret;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function stringField(record: Record<string, unknown>, key: string) {
  return typeof record[key] === 'string' ? record[key].trim() : '';
}

export function numberField(record: Record<string, unknown>, key: string) {
  const value = Number(record[key]);
  return Number.isSafeInteger(value) ? value : null;
}

export function recordField(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return isRecord(value) ? value : null;
}

export function isPaymentProductId(value: unknown): value is PaymentProductId {
  return typeof value === 'string' && Object.hasOwn(PAYMENT_PRODUCTS, value);
}

export function verifyRazorpayHmac(message: string | Uint8Array, signature: string, secret: string) {
  if (!/^[\da-f]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(message).digest();
  const received = Buffer.from(signature, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function razorpayRequest(path: string, config = getRazorpayConfig(), init?: RequestInit) {
  const authorization = Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${authorization}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    signal: init?.signal ?? AbortSignal.timeout(12_000),
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new RazorpayRequestError('Razorpay returned an unreadable response.', response.status || 502);
  }
  if (!response.ok || !isRecord(body)) {
    const description = isRecord(body) && isRecord(body.error) && typeof body.error.description === 'string'
      ? body.error.description
      : 'Razorpay could not complete the request.';
    throw new RazorpayRequestError(description, response.status || 502);
  }
  return body;
}

export async function settleRazorpayPayment(input: {
  userId: string;
  paymentId: string;
  orderId: string | null;
  subscriptionId: string | null;
  productId: PaymentProductId;
  amountPaise: number;
}) {
  const serviceClient = getSupabaseServiceClient();
  const { data, error } = await serviceClient.rpc('settle_razorpay_payment', {
    p_user_id: input.userId,
    p_payment_id: input.paymentId,
    p_order_id: input.orderId,
    p_subscription_id: input.subscriptionId,
    p_product_id: input.productId,
    p_amount_paise: input.amountPaise,
  });
  if (error) throw error;
  const settlement = data?.[0];
  if (!settlement) throw new Error('Payment settlement returned no result.');
  return settlement;
}

export async function verifyAndSettleOrderPayment(
  orderId: string,
  paymentId: string,
  expectedUserId?: string,
) {
  const config = getRazorpayConfig();
  const [order, payment] = await Promise.all([
    razorpayRequest(`/orders/${encodeURIComponent(orderId)}`, config),
    razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`, config),
  ]);
  const notes = recordField(order, 'notes');
  const userId = stringField(notes ?? {}, 'user_id');
  const productId = stringField(notes ?? {}, 'product_id');
  if (
    !userId
    || (expectedUserId && userId !== expectedUserId)
    || !isPaymentProductId(productId)
    || productId === 'pro_pass_monthly'
  ) {
    throw new RazorpayRequestError('Payment order metadata is invalid.', 400);
  }

  const product = PAYMENT_PRODUCTS[productId];
  if (
    stringField(order, 'id') !== orderId
    || numberField(order, 'amount') !== product.amountPaise
    || stringField(order, 'currency') !== 'INR'
    || stringField(payment, 'id') !== paymentId
    || stringField(payment, 'order_id') !== orderId
    || numberField(payment, 'amount') !== product.amountPaise
    || stringField(payment, 'currency') !== 'INR'
  ) {
    throw new RazorpayRequestError('Payment details do not match the order.', 400);
  }
  if (stringField(payment, 'status') !== 'captured') {
    if (stringField(payment, 'status') === 'authorized') return { status: 'pending' as const };
    throw new RazorpayRequestError('Payment has not been captured.', 400);
  }

  const settlement = await settleRazorpayPayment({
    userId,
    paymentId,
    orderId,
    subscriptionId: null,
    productId,
    amountPaise: product.amountPaise,
  });
  return { status: 'paid' as const, userId, productId, settlement };
}

export async function verifyAndSettleSubscriptionPayment(
  subscriptionId: string,
  paymentId: string,
  expectedUserId?: string,
) {
  const config = getRazorpayConfig();
  if (!config.proPassPlanId) throw new Error('Razorpay Pro Pass plan ID is not configured.');
  const [subscription, payment] = await Promise.all([
    razorpayRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`, config),
    razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`, config),
  ]);
  const notes = recordField(subscription, 'notes');
  const userId = stringField(notes ?? {}, 'user_id');
  if (
    !userId
    || (expectedUserId && userId !== expectedUserId)
    || stringField(notes ?? {}, 'product_id') !== 'pro_pass_monthly'
    || stringField(subscription, 'plan_id') !== config.proPassPlanId
    || stringField(subscription, 'id') !== subscriptionId
  ) {
    throw new RazorpayRequestError('Subscription metadata is invalid.', 400);
  }
  const paymentSubscriptionId = stringField(payment, 'subscription_id');
  if (
    stringField(payment, 'id') !== paymentId
    || paymentSubscriptionId !== subscriptionId
    || stringField(payment, 'currency') !== 'INR'
  ) {
    throw new RazorpayRequestError('Subscription payment details are invalid.', 400);
  }
  if (stringField(payment, 'status') !== 'captured') {
    if (stringField(payment, 'status') === 'authorized') return { status: 'pending' as const };
    throw new RazorpayRequestError('Subscription payment has not been captured.', 400);
  }
  const paidAmount = numberField(payment, 'amount');
  if (paidAmount !== PAYMENT_PRODUCTS.pro_pass_monthly.amountPaise) {
    if (paidAmount !== null && paidAmount < PAYMENT_PRODUCTS.pro_pass_monthly.amountPaise) {
      return { status: 'pending' as const };
    }
    throw new RazorpayRequestError('Subscription payment amount does not match the plan.', 400);
  }

  const settlement = await settleRazorpayPayment({
    userId,
    paymentId,
    orderId: stringField(payment, 'order_id') || null,
    subscriptionId,
    productId: 'pro_pass_monthly',
    amountPaise: paidAmount,
  });
  return { status: 'paid' as const, userId, productId: 'pro_pass_monthly' as const, settlement };
}
