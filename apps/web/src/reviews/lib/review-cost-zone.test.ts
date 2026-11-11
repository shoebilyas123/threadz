import { UNIT_OVERAGE_BUFFER } from '@brainstormer/shared';
import { describe, expect, it } from 'vitest';
import { reviewCostZone } from './review-cost-zone';

describe('reviewCostZone', () => {
  it('runs when the cost fits in the units left', () => {
    expect(reviewCostZone(3, 10)).toBe('run');
    expect(reviewCostZone(3, 3)).toBe('run');
  });

  it('asks to confirm when the cost passes the units left but stays within the buffer', () => {
    expect(reviewCostZone(4, 3)).toBe('confirm');
    expect(reviewCostZone(3 + UNIT_OVERAGE_BUFFER, 3)).toBe('confirm');
  });

  it('asks to upgrade once the cost passes the units left plus the buffer', () => {
    expect(reviewCostZone(3 + UNIT_OVERAGE_BUFFER + 1, 3)).toBe('upgrade');
  });

  it('asks to upgrade when no units are left, however small the review', () => {
    expect(reviewCostZone(1, 0)).toBe('upgrade');
    expect(reviewCostZone(1, -2)).toBe('upgrade');
  });
});
