import { UNIT_OVERAGE_BUFFER } from '@brainstormer/shared';
import type { ReviewCostZone } from '../types/review';

/**
 * Decides what a review should do given what it costs and how many units the user has left.
 * @param cost Units the review will use.
 * @param remaining Units left in the cycle; zero or less means none.
 * @returns `run` when it fits, `confirm` when it passes the units left but stays within the grace buffer, `upgrade` when none are left or it passes the buffer.
 */
export function reviewCostZone(cost: number, remaining: number): ReviewCostZone {
  if (remaining <= 0) return 'upgrade';
  if (cost <= remaining) return 'run';
  return cost <= remaining + UNIT_OVERAGE_BUFFER ? 'confirm' : 'upgrade';
}
