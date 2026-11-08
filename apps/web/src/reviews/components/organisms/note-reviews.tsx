import { Hooks } from '@/globals';
import type { Editor } from '@tiptap/core';
import { type RefObject, useEffect, useRef } from 'react';
import { useAutoReview } from '../../hooks/use-auto-review';
import { useDeleteReview } from '../../hooks/use-delete-review';
import { useReviewAnchorSync } from '../../hooks/use-review-anchor-sync';
import { useReviewSettings } from '../../hooks/use-review-settings';
import { useReviews } from '../../hooks/use-reviews';
import { seedReviewAnchors, setReviewCheckpoint } from '../../lib/review-anchors-extension';
import { AllGoodBadge } from './all-good-badge';
import { CommentGutters } from './comment-gutters';
import { CommentMarkers } from './comment-markers';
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
 * plus the comments themselves (gutters on wide screens, inline markers + a modal where gutters
 * don't fit). Owns the note's rolling summary ref, shared between Auto and Manual/Ask calls so a
 * local BYO provider always sees the latest context regardless of which one produced it.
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
  const deleteReview = useDeleteReview(noteId);
  const summaryRef = useRef(reviewSummary);
  useAutoReview(editor, noteId, settings, summaryRef);
  useReviewAnchorSync(editor, noteId, reviews);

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
        <CommentGutters
          editor={editor}
          reviews={reviews}
          containerRef={containerRef}
          onDelete={(id) => deleteReview.mutate(id)}
        />
      ) : (
        <CommentMarkers
          editor={editor}
          reviews={reviews}
          containerRef={containerRef}
          onDelete={(id) => deleteReview.mutate(id)}
        />
      )}
    </>
  );
}
