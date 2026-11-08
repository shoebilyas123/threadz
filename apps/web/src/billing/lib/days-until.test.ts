import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { daysUntil } from './days-until';

describe('daysUntil', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts whole days to a future date', () => {
    expect(daysUntil('2026-01-06T00:00:00.000Z')).toBe(5);
  });

  it('returns 0 for the current moment', () => {
    expect(daysUntil('2026-01-01T00:00:00.000Z')).toBe(0);
  });

  it('returns a non-positive value for a past date', () => {
    expect(daysUntil('2025-12-31T00:00:00.000Z')).toBeLessThanOrEqual(0);
  });

  it('accepts a Date instance', () => {
    expect(daysUntil(new Date('2026-01-16T00:00:00.000Z'))).toBe(15);
  });
});
