import { describe, expect, it } from 'vitest';
import { buildLeaderPath } from './leader-path';

describe('buildLeaderPath', () => {
  it('starts straight at the anchor point, at the anchor height, out to the bend', () => {
    const path = buildLeaderPath({ fromX: 10, fromY: 20, bendX: 40, toX: 100, toY: 50 });
    expect(path.startsWith('M 10 20 L 40 20')).toBe(true);
  });

  it('ends the curve at the card edge', () => {
    const path = buildLeaderPath({ fromX: 10, fromY: 20, bendX: 40, toX: 100, toY: 50 });
    expect(path.endsWith('100 50')).toBe(true);
  });

  it('uses the midpoint between the bend and the card edge for both bezier control points', () => {
    const path = buildLeaderPath({ fromX: 0, fromY: 20, bendX: 40, toX: 100, toY: 50 });
    expect(path).toBe('M 0 20 L 40 20 C 70 20 70 50 100 50');
  });

  it('works symmetrically when the card is to the left of the anchor', () => {
    const path = buildLeaderPath({ fromX: 100, fromY: 20, bendX: 60, toX: 0, toY: 50 });
    expect(path).toBe('M 100 20 L 60 20 C 30 20 30 50 0 50');
  });
});
