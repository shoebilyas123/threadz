import { api } from '@/globals';
import type { Currency, SubscriptionInterval } from '@brainstormer/shared';

export interface CreateSubscriptionInput {
  interval: SubscriptionInterval;
  currency: Currency;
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
