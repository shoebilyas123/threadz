import { Hooks } from '@/globals';
import type { Editor } from '@tiptap/core';
import { type RefObject, useEffect, useRef } from 'react';
import { useAutoReview } from '../../hooks/use-auto-review';
import { useExpandedReviews } from '../../hooks/use-expanded-reviews';
import { useReviewSettings } from '../../hooks/use-review-settings';
import { useReviews } from '../../hooks/use-reviews';
import { seedReviewAnchors, setReviewCheckpoint } from '../../lib/review-anchors-extension';
import { CommentCard } from '../molecules/comment-card';
import { AllGoodBadge } from './all-good-badge';
import { CommentGutters } from './comment-gutters';
import { ScanningBadge } from './scanning-badge';
import { SelectionReviewMenu } from './selection-review-menu';

interface Props {
  editor: Editor | null;
  noteId: string;
  reviewCheckpoint: number;
  reviewSummary: string | null;
  containerRef: RefObject<HTMLDivElement | null>;
}

/**
 * Composes the review feature onto a note: seeds saved anchors and the checkpoint once the
 * editor and reviews are both ready, runs the Auto review loop, and renders the selection menu
 * plus the comments themselves (gutters on wide screens, a stacked list otherwise). Owns the
 * note's rolling summary ref, shared between Auto and Manual/Ask calls so a local BYO provider
 * always sees the latest context regardless of which one produced it.
 */
export function NoteReviews({
  editor,
  noteId,
  reviewCheckpoint,
  reviewSummary,
  containerRef,
}: Props) {
  const reviewsQuery = useReviews(noteId);
  const reviews = reviewsQuery.data ?? [];
  const { settings } = useReviewSettings();
  const tier = Hooks.useLayoutTier();
  const { isExpanded, toggle } = useExpandedReviews(reviews);
  const summaryRef = useRef(reviewSummary);
  useAutoReview(editor, noteId, settings, summaryRef);

  const seededFor = useRef<Editor | null>(null);
  useEffect(() => {
    if (!editor || !reviewsQuery.data || seededFor.current === editor) return;
    seedReviewAnchors(
      editor,
      reviewsQuery.data.map((review) => ({
        reviewId: review.id,
        from: review.anchorFrom,
        to: review.anchorTo,
      })),
    );
    setReviewCheckpoint(editor, reviewCheckpoint);
    summaryRef.current = reviewSummary;
    seededFor.current = editor;
  }, [editor, reviewsQuery.data, reviewCheckpoint, reviewSummary, summaryRef]);

  if (!editor) return null;

  return (
    <>
      <SelectionReviewMenu
        editor={editor}
        noteId={noteId}
        settings={settings}
        summaryRef={summaryRef}
      />
      <ScanningBadge editor={editor} />
      <AllGoodBadge editor={editor} />
      {tier === 'desktop' ? (
        <CommentGutters editor={editor} reviews={reviews} containerRef={containerRef} />
      ) : (
        <div className="mt-6 space-y-3">
          {reviews.map((review) => (
            <CommentCard
              key={review.id}
              review={review}
              removed={false}
              expanded={isExpanded(review.id)}
              onToggleExpand={() => toggle(review.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
