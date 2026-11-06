import { lib } from '@/globals';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { layoutComments } from '../../lib/layout-comments';
import { getReviewAnchorsState } from '../../lib/review-anchors-extension';
import type { ReviewRecord } from '../../types/review';
import { CommentCard } from '../molecules/comment-card';

const FALLBACK_HEIGHT = 140;

interface Props {
  editor: Editor;
  reviews: ReviewRecord[];
  containerRef: RefObject<HTMLDivElement | null>;
}

/**
 * Positions each review's comment card beside the editor: right gutter first aligned with its
 * anchored text, left on overlap, pushed down when both sides are already occupied there.
 */
export function CommentGutters({ editor, reviews, containerRef }: Props) {
  const anchorsState = useEditorState({
    editor,
    selector: ({ editor: instance }) => getReviewAnchorsState(instance),
  });

  const [heights, setHeights] = useState<Record<string, number>>({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const anchorsById = new Map(
    (anchorsState?.anchors ?? []).map((anchor) => [anchor.reviewId, anchor]),
  );
  const containerTop = containerRef.current?.getBoundingClientRect().top ?? 0;

  const items = reviews.flatMap((review) => {
    const anchor = anchorsById.get(review.id);
    if (!anchor) return [];
    const anchorY = editor.view.coordsAtPos(anchor.from).top - containerTop;
    return [{ review, anchor, anchorY }];
  });

  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    let changed = false;
    for (const item of items) {
      const measured = cardRefs.current[item.review.id]?.offsetHeight;
      next[item.review.id] = measured ?? FALLBACK_HEIGHT;
      if (next[item.review.id] !== heights[item.review.id]) changed = true;
    }
    if (changed || Object.keys(next).length !== Object.keys(heights).length) setHeights(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((item) => item.review.id).join(','), anchorsState]);

  const placements = new Map(
    layoutComments(
      items.map((item) => ({
        id: item.review.id,
        anchorY: item.anchorY,
        height: heights[item.review.id] ?? FALLBACK_HEIGHT,
      })),
    ).map((placement) => [placement.id, placement]),
  );

  return (
    <>
      {items.map(({ review, anchor }) => {
        const placement = placements.get(review.id);
        if (!placement) return null;
        return (
          <div
            key={review.id}
            ref={(el) => {
              cardRefs.current[review.id] = el;
            }}
            className={lib.cn(
              'absolute w-72',
              placement.side === 'right' ? 'left-[calc(100%+2rem)]' : 'right-[calc(100%+2rem)]',
            )}
            style={{ top: placement.top }}
          >
            <CommentCard review={review} removed={anchor.removed} />
          </div>
        );
      })}
    </>
  );
}
