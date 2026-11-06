import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ReviewRecord } from '../types/review';
import { useExpandedReviews } from './use-expanded-reviews';

function review(id: string): ReviewRecord {
  return {
    id,
    kind: 'AUTO',
    source: 'BUILT_IN',
    anchorFrom: 0,
    anchorTo: 10,
    reviewedText: 'text',
    question: null,
    output: { factCheck: [], misleading: [], wrongAssumptions: [], suggestions: [], summary: '' },
    createdAt: new Date().toISOString(),
  };
}

describe('useExpandedReviews', () => {
  it('expands only the latest review by default', () => {
    const reviews = [review('a'), review('b'), review('c')];
    const { result } = renderHook(() => useExpandedReviews(reviews));

    expect(result.current.isExpanded('a')).toBe(false);
    expect(result.current.isExpanded('b')).toBe(false);
    expect(result.current.isExpanded('c')).toBe(true);
  });

  it('toggling the latest collapses it, toggling again re-expands it', () => {
    const reviews = [review('a'), review('b')];
    const { result } = renderHook(() => useExpandedReviews(reviews));

    act(() => result.current.toggle('b'));
    expect(result.current.isExpanded('b')).toBe(false);

    act(() => result.current.toggle('b'));
    expect(result.current.isExpanded('b')).toBe(true);
  });

  it('toggling an older review expands it independently of the latest', () => {
    const reviews = [review('a'), review('b')];
    const { result } = renderHook(() => useExpandedReviews(reviews));

    act(() => result.current.toggle('a'));

    expect(result.current.isExpanded('a')).toBe(true);
    expect(result.current.isExpanded('b')).toBe(true);
  });

  it('resets every manual toggle when a new review arrives', () => {
    const { result, rerender } = renderHook(({ reviews }) => useExpandedReviews(reviews), {
      initialProps: { reviews: [review('a'), review('b')] },
    });

    act(() => {
      result.current.toggle('a');
      result.current.toggle('b');
    });
    expect(result.current.isExpanded('a')).toBe(true);
    expect(result.current.isExpanded('b')).toBe(false);

    rerender({ reviews: [review('a'), review('b'), review('c')] });

    expect(result.current.isExpanded('a')).toBe(false);
    expect(result.current.isExpanded('b')).toBe(false);
    expect(result.current.isExpanded('c')).toBe(true);
  });
});
