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

function authHeader(creds: RazorpayCredentials): string {
  return `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
}

async function request<T>(
  creds: RazorpayCredentials,
  method: string,
  path: string,
  body: unknown,
): Promise<T> {
  const response = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: authHeader(creds) },
    body: JSON.stringify(body),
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
 * Cancels a Razorpay subscription immediately.
 * @param creds The server's Razorpay key ID and secret.
 * @param subscriptionId The Razorpay subscription to cancel.
 * @returns The cancelled subscription.
 */
export function cancelRazorpaySubscription(
  creds: RazorpayCredentials,
  subscriptionId: string,
): Promise<RazorpaySubscription> {
  return request(creds, 'POST', `/subscriptions/${subscriptionId}/cancel`, {
    cancel_at_cycle_end: false,
  });
}
