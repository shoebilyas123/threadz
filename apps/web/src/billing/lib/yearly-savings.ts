import type { SubscriptionInterval } from '@brainstormer/shared';

/**
 * Works out how much cheaper the yearly plan is than twelve monthly payments.
 * @param prices Plan prices in the smallest currency unit, by interval.
 * @returns The saving as a whole percentage, 0 when yearly is not cheaper.
 */
export function yearlySavingsPercent(prices: Record<SubscriptionInterval, number>): number {
  const saving = Math.round((1 - prices.YEARLY / (prices.MONTHLY * 12)) * 100);
  return Math.max(saving, 0);
}
