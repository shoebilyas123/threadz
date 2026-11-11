import { describe, expect, it } from 'vitest';
import { yearlySavingsPercent } from './yearly-savings';

describe('yearlySavingsPercent', () => {
  it('compares the yearly price with twelve monthly payments', () => {
    expect(yearlySavingsPercent({ MONTHLY: 19900, YEARLY: 179900 })).toBe(25);
    expect(yearlySavingsPercent({ MONTHLY: 500, YEARLY: 4800 })).toBe(20);
  });

  it('is zero when yearly costs the same or more', () => {
    expect(yearlySavingsPercent({ MONTHLY: 1000, YEARLY: 12000 })).toBe(0);
    expect(yearlySavingsPercent({ MONTHLY: 1000, YEARLY: 15000 })).toBe(0);
  });
});
