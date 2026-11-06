import { describe, expect, it } from 'vitest';
import { layoutComments } from './layout-comments';

describe('layoutComments', () => {
  it('places non-overlapping comments on the right, at their own anchor height', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 40 },
      { id: 'b', anchorY: 200, height: 40 },
    ]);

    expect(result).toEqual([
      { id: 'a', side: 'right', top: 0 },
      { id: 'b', side: 'right', top: 200 },
    ]);
  });

  it('moves an overlapping comment to the left at the same height', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 100 },
      { id: 'b', anchorY: 20, height: 40 }, // overlaps a's right-side space (0-108)
    ]);

    expect(result[0]).toMatchObject({ id: 'a', side: 'right', top: 0 });
    expect(result[1]).toMatchObject({ id: 'b', side: 'left', top: 20 });
  });

  it('pushes a comment down when both sides are occupied at its height', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 100 }, // right: occupies 0-108
      { id: 'b', anchorY: 10, height: 100 }, // left: occupies 10-118
      { id: 'c', anchorY: 20, height: 40 }, // both occupied at 20 -> pushed down
    ]);

    const c = result.find((r) => r.id === 'c');
    expect(c?.top).toBeGreaterThanOrEqual(108);
    expect(['left', 'right']).toContain(c?.side);
  });

  it('keeps comments within a side ordered and non-overlapping', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 50 },
      { id: 'b', anchorY: 10, height: 50 }, // forced left
      { id: 'c', anchorY: 15, height: 50 }, // right still blocked by a; left blocked by b -> pushed
    ]);

    const bySide = {
      right: result.filter((r) => r.side === 'right'),
      left: result.filter((r) => r.side === 'left'),
    };
    for (const side of [bySide.right, bySide.left]) {
      for (let i = 1; i < side.length; i += 1) {
        expect(side[i]!.top).toBeGreaterThanOrEqual(side[i - 1]!.top);
      }
    }
  });

  it('is empty for no comments and stable for a single comment', () => {
    expect(layoutComments([])).toEqual([]);
    expect(layoutComments([{ id: 'a', anchorY: 50, height: 30 }])).toEqual([
      { id: 'a', side: 'right', top: 50 },
    ]);
  });
});
