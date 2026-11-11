import { api } from '@/globals';

export interface UsageSummary {
  plan: 'FREE' | 'PAID';
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export const usageKey = ['usage'] as const;

export function fetchUsage(): Promise<UsageSummary> {
  return api.apiRequest<UsageSummary>('/usage');
}
