import type { CURRENCIES, SUBSCRIPTION_INTERVALS } from '../constants/billing.js';

export type Currency = (typeof CURRENCIES)[number];
export type SubscriptionInterval = (typeof SUBSCRIPTION_INTERVALS)[number];

export type PlanTier = 'FREE' | 'PAID';

export interface UsageSummary {
  plan: PlanTier;
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
}
