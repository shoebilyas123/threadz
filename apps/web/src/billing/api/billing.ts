import { api } from '@/globals';
import type { Currency, SubscriptionInterval } from '@brainstormer/shared';

export interface CreateSubscriptionInput {
  interval: SubscriptionInterval;
}

export interface CreateSubscriptionResult {
  subscriptionId: string;
  keyId: string;
}

export function createSubscription(
  input: CreateSubscriptionInput,
): Promise<CreateSubscriptionResult> {
  return api.apiJson<CreateSubscriptionResult>('/billing/subscriptions', 'POST', input);
}

export function cancelSubscription(): Promise<void> {
  return api.apiRequest<void>('/billing/cancel', { method: 'POST' });
}

export interface ConfirmPaymentInput {
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  razorpaySignature: string;
}

export interface ConfirmPaymentResult {
  status: 'CAPTURED';
}

export function confirmPayment(input: ConfirmPaymentInput): Promise<ConfirmPaymentResult> {
  return api.apiJson<ConfirmPaymentResult>('/billing/confirm', 'POST', input);
}

export interface SubscriptionHistoryEntry {
  id: string;
  interval: SubscriptionInterval;
  currency: Currency;
  status: string;
  label: 'active' | 'cancelled' | 'past';
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export const billingHistoryKey = ['billing', 'history'] as const;

export function fetchBillingHistory(): Promise<SubscriptionHistoryEntry[]> {
  return api.apiRequest<SubscriptionHistoryEntry[]>('/billing/history');
}

export interface PricingSummary {
  currency: Currency;
  prices: Record<SubscriptionInterval, number>;
  subscribable: boolean;
}

export const pricingKey = ['billing', 'pricing'] as const;

export function fetchPricing(): Promise<PricingSummary> {
  return api.apiRequest<PricingSummary>('/billing/pricing');
}
