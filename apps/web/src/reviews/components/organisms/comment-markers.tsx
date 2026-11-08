import { components } from '@/globals';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { Sparkles } from 'lucide-react';
import { type RefObject, useState } from 'react';
import { getReviewAnchorsState } from '../../lib/review-anchors-extension';
import type { ReviewRecord } from '../../types/review';
import { CommentCard } from '../molecules/comment-card';

interface Props {
  editor: Editor;
  reviews: ReviewRecord[];
  containerRef: RefObject<HTMLDivElement | null>;
  onDelete: (reviewId: string) => void;
}

/**
 * Marks the end of each scanned block with a small clickable Sparkles icon, for layouts too
 * narrow for side gutters (tablet/phone). Clicking a marker opens that review's comment in a
 * modal, rather than floating a card beside text that has no room for one.
 */
export function CommentMarkers({ editor, reviews, containerRef, onDelete }: Props) {
  const anchors = useEditorState({
    editor,
    selector: ({ editor: instance }) => getReviewAnchorsState(instance)?.anchors,
  });
  const [openReviewId, setOpenReviewId] = useState<string | null>(null);

  const anchorsById = new Map((anchors ?? []).map((anchor) => [anchor.reviewId, anchor]));
  // eslint-disable-next-line react/refs -- reads a live layout snapshot during render, same as comment-gutters.tsx
  const containerRect = containerRef.current?.getBoundingClientRect();
  const containerTop = containerRect?.top ?? 0;
  const containerLeft = containerRect?.left ?? 0;

  const markers = reviews.flatMap((review) => {
    const anchor = anchorsById.get(review.id);
    if (!anchor) return [];
    const pos = Math.min(anchor.to, editor.state.doc.content.size);
    const coords = editor.view.coordsAtPos(pos);
    return [{ review, x: coords.right - containerLeft, y: coords.top - containerTop }];
  });

  const openReview = reviews.find((review) => review.id === openReviewId) ?? null;

  return (
    <>
      {markers.map(({ review, x, y }) => (
        <button
          key={review.id}
          type="button"
          onClick={() => setOpenReviewId(review.id)}
          aria-label="View review comment"
          className="bg-primary text-primary-foreground absolute z-10 flex size-5 -translate-y-1/2 items-center justify-center rounded-full shadow-popover"
          style={{ left: x, top: y }}
        >
          <Sparkles className="size-3" />
        </button>
      ))}

      <components.Dialog
        open={openReview !== null}
        onOpenChange={(open) => {
          if (!open) setOpenReviewId(null);
        }}
      >
        <components.DialogContent>
          {openReview ? (
            <CommentCard
              review={openReview}
              removed={anchorsById.get(openReview.id)?.removed ?? false}
              expanded
              onToggleExpand={() => {}}
              insideModal
              onDelete={() => {
                onDelete(openReview.id);
                setOpenReviewId(null);
              }}
            />
          ) : null}
        </components.DialogContent>
      </components.Dialog>
    </>
  );
}
