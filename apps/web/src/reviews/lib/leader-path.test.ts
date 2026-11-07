import { describe, expect, it } from 'vitest';
import { buildLeaderPath } from './leader-path';

describe('buildLeaderPath', () => {
  it('starts the path at the anchor point and ends at the card edge', () => {
    const path = buildLeaderPath({ fromX: 10, fromY: 20, toX: 100, toY: 50 });
    expect(path.startsWith('M 10 20')).toBe(true);
    expect(path.endsWith('100 50')).toBe(true);
  });

  it('uses the horizontal midpoint for both bezier control points', () => {
    const path = buildLeaderPath({ fromX: 0, fromY: 20, toX: 100, toY: 50 });
    expect(path).toBe('M 0 20 C 50 20 50 50 100 50');
  });

  it('works symmetrically when the card is to the left of the anchor', () => {
    const path = buildLeaderPath({ fromX: 100, fromY: 20, toX: 0, toY: 50 });
    expect(path).toBe('M 100 20 C 50 20 50 50 0 50');
  });
});
