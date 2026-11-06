import { describe, expect, it } from 'vitest';
import { monthlyWindowSince } from './billing-cycle.js';

const iso = (window: { start: Date; end: Date }) => ({
  start: window.start.toISOString(),
  end: window.end.toISOString(),
});

describe('monthlyWindowSince', () => {
  it('returns the current month when now is after the anchor day', () => {
    const anchor = new Date('2026-03-10T08:00:00.000Z');
    const now = new Date('2026-11-15T12:00:00.000Z');

    expect(iso(monthlyWindowSince(anchor, now))).toEqual({
      start: '2026-11-10T08:00:00.000Z',
      end: '2026-12-10T08:00:00.000Z',
    });
  });

  it("returns the previous month when now is before this month's anchor day", () => {
    const anchor = new Date('2026-03-10T08:00:00.000Z');
    const now = new Date('2026-11-05T12:00:00.000Z');

    expect(iso(monthlyWindowSince(anchor, now))).toEqual({
      start: '2026-10-10T08:00:00.000Z',
      end: '2026-11-10T08:00:00.000Z',
    });
  });

  it('treats the exact anchor instant as the start of the new cycle', () => {
    const anchor = new Date('2026-03-10T08:00:00.000Z');
    const now = new Date('2026-11-10T08:00:00.000Z');

    expect(monthlyWindowSince(anchor, now).start.toISOString()).toBe('2026-11-10T08:00:00.000Z');
  });

  it('clamps a 31st-of-the-month anchor to February, then recovers the 31st in March', () => {
    const anchor = new Date('2026-01-31T00:00:00.000Z');

    // Just after February's clamped boundary: a short, 28-day cycle.
    expect(iso(monthlyWindowSince(anchor, new Date('2026-02-28T12:00:00.000Z')))).toEqual({
      start: '2026-02-28T00:00:00.000Z',
      end: '2026-03-31T00:00:00.000Z',
    });

    // Just after March's boundary: the anchor day is back to the 31st, not stuck at 28.
    expect(iso(monthlyWindowSince(anchor, new Date('2026-03-31T12:00:00.000Z')))).toEqual({
      start: '2026-03-31T00:00:00.000Z',
      end: '2026-04-30T00:00:00.000Z',
    });
  });

  it('clamps a February 29 anchor to February 28 in a non-leap year', () => {
    const anchor = new Date('2024-02-29T00:00:00.000Z');

    expect(iso(monthlyWindowSince(anchor, new Date('2025-02-28T12:00:00.000Z')))).toEqual({
      start: '2025-02-28T00:00:00.000Z',
      end: '2025-03-29T00:00:00.000Z',
    });
  });

  it('rolls over the year boundary in both directions', () => {
    const anchor = new Date('2026-01-15T00:00:00.000Z');

    expect(iso(monthlyWindowSince(anchor, new Date('2026-01-05T00:00:00.000Z')))).toEqual({
      start: '2025-12-15T00:00:00.000Z',
      end: '2026-01-15T00:00:00.000Z',
    });

    expect(iso(monthlyWindowSince(anchor, new Date('2026-12-20T00:00:00.000Z')))).toEqual({
      start: '2026-12-15T00:00:00.000Z',
      end: '2027-01-15T00:00:00.000Z',
    });
  });
});
