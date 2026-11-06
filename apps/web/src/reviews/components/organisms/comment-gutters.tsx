import { lib } from '@/globals';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useExpandedReviews } from '../../hooks/use-expanded-reviews';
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
  const { isExpanded, toggle } = useExpandedReviews(reviews);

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

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      setHeights((previous) => {
        const next = { ...previous };
        let changed = false;
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-review-id');
          if (!id) continue;
          const height = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
          if (next[id] !== height) {
            next[id] = height;
            changed = true;
          }
        }
        return changed ? next : previous;
      });
    });

    for (const item of items) {
      const el = cardRefs.current[item.review.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((item) => item.review.id).join(',')]);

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
            data-review-id={review.id}
            className={lib.cn(
              'absolute w-72',
              placement.side === 'right' ? 'left-[calc(100%+2rem)]' : 'right-[calc(100%+2rem)]',
            )}
            style={{ top: placement.top }}
          >
            <CommentCard
              review={review}
              removed={anchor.removed}
              expanded={isExpanded(review.id)}
              onToggleExpand={() => toggle(review.id)}
            />
          </div>
        );
      })}
    </>
  );
}
