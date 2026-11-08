import { BillingUnavailableException } from './billing.errors.js';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
}

export interface RazorpaySubscription {
  id: string;
  status: string;
  current_start: number | null;
  current_end: number | null;
}

export interface RazorpayPayment {
  id: string;
  status: string;
  amount: number;
  currency: string;
  order_id: string | null;
  error_code: string | null;
  error_description: string | null;
}

function authHeader(creds: RazorpayCredentials): string {
  return `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
}

async function request<T>(
  creds: RazorpayCredentials,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: authHeader(creds) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new BillingUnavailableException(`Razorpay responded with ${response.status}`);
  }
  return (await response.json()) as T;
}

/**
 * Creates a Razorpay subscription against an existing plan.
 * @param creds The server's Razorpay key ID and secret.
 * @param params The plan to subscribe to and how many billing cycles to run.
 * @returns The created subscription (status starts as `created`, pending checkout).
 */
export function createRazorpaySubscription(
  creds: RazorpayCredentials,
  params: { planId: string; totalCount: number },
): Promise<RazorpaySubscription> {
  return request(creds, 'POST', '/subscriptions', {
    plan_id: params.planId,
    total_count: params.totalCount,
    customer_notify: 1,
  });
}

/**
 * Cancels a Razorpay subscription, either immediately or at the end of the current
 * billing cycle.
 * @param creds The server's Razorpay key ID and secret.
 * @param subscriptionId The Razorpay subscription to cancel.
 * @param options Whether to defer cancellation to the cycle's end (default) or apply it now.
 * @returns The subscription as Razorpay sees it right after the request.
 */
export function cancelRazorpaySubscription(
  creds: RazorpayCredentials,
  subscriptionId: string,
  options: { cancelAtCycleEnd: boolean } = { cancelAtCycleEnd: true },
): Promise<RazorpaySubscription> {
  return request(creds, 'POST', `/subscriptions/${subscriptionId}/cancel`, {
    cancel_at_cycle_end: options.cancelAtCycleEnd,
  });
}

/**
 * Fetches a payment by ID, for confirming its status/amount authoritatively
 * rather than trusting the client's Checkout callback.
 * @param creds The server's Razorpay key ID and secret.
 * @param paymentId The Razorpay payment to fetch.
 * @returns The payment as Razorpay currently sees it.
 */
export function fetchRazorpayPayment(
  creds: RazorpayCredentials,
  paymentId: string,
): Promise<RazorpayPayment> {
  return request(creds, 'GET', `/payments/${paymentId}`);
}

/**
 * Fetches a subscription by ID, so its status/period can be synced locally right after a
 * payment is confirmed instead of waiting on the webhook alone.
 * @param creds The server's Razorpay key ID and secret.
 * @param subscriptionId The Razorpay subscription to fetch.
 * @returns The subscription as Razorpay currently sees it.
 */
export function fetchRazorpaySubscription(
  creds: RazorpayCredentials,
  subscriptionId: string,
): Promise<RazorpaySubscription> {
  return request(creds, 'GET', `/subscriptions/${subscriptionId}`);
}
