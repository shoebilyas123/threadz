import { describe, expect, it } from 'vitest';
import { layoutComments } from './layout-comments';

describe('layoutComments', () => {
  it('alternates sides in document order: left, right, left, ...', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 40 },
      { id: 'b', anchorY: 50, height: 40 },
      { id: 'c', anchorY: 100, height: 40 },
    ]);

    expect(result.map((r) => r.side)).toEqual(['left', 'right', 'left']);
  });

  it('places a non-overlapping comment at its own anchor height', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 40 },
      { id: 'b', anchorY: 200, height: 40 },
    ]);

    expect(result).toEqual([
      { id: 'a', side: 'left', top: 0 },
      { id: 'b', side: 'right', top: 200 },
    ]);
  });

  it('pushes a same-side comment down when it would overlap the one above it', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 100 }, // left: occupies 0-108
      { id: 'b', anchorY: 20, height: 40 }, // right: free, stays at its own anchor
      { id: 'c', anchorY: 20, height: 40 }, // left again: a still occupies up to 108 -> pushed
    ]);

    expect(result[0]).toMatchObject({ id: 'a', side: 'left', top: 0 });
    expect(result[1]).toMatchObject({ id: 'b', side: 'right', top: 20 });
    expect(result[2]).toMatchObject({ id: 'c', side: 'left', top: 108 });
  });

  it('keeps comments within a side ordered and non-overlapping', () => {
    const result = layoutComments([
      { id: 'a', anchorY: 0, height: 50 },
      { id: 'b', anchorY: 10, height: 50 },
      { id: 'c', anchorY: 15, height: 50 }, // same side as a, blocked -> pushed below a
      { id: 'd', anchorY: 15, height: 50 }, // same side as b, blocked -> pushed below b
    ]);

    const bySide = {
      left: result.filter((r) => r.side === 'left'),
      right: result.filter((r) => r.side === 'right'),
    };
    for (const side of [bySide.left, bySide.right]) {
      for (let i = 1; i < side.length; i += 1) {
        expect(side[i]!.top).toBeGreaterThanOrEqual(side[i - 1]!.top);
      }
    }
  });

  it('is empty for no comments and stable for a single comment', () => {
    expect(layoutComments([])).toEqual([]);
    expect(layoutComments([{ id: 'a', anchorY: 50, height: 30 }])).toEqual([
      { id: 'a', side: 'left', top: 50 },
    ]);
  });
});
