import type { Editor } from '@tiptap/core';
import { useEffect, useRef } from 'react';
import { getReviewAnchorsState } from '../lib/review-anchors-extension';
import type { ReviewRecord } from '../types/review';
import { useUpdateReviewAnchor } from './use-update-review-anchor';

// Waits for typing to settle before reconciling, so a run of keystrokes doesn't fire a request
// per transaction - only once editing within a block has paused.
const SYNC_DEBOUNCE_MS = 800;

/**
 * Persists a still-live review's shrunk/shifted anchor so a later reload doesn't seed a stale,
 * out-of-range position. Deliberately does not decide deletions itself - whether a review's
 * scanned block is gone entirely is a judgment call the server makes authoritatively (against
 * the note's actual saved content) on every save, not something this client-side anchor state
 * is trusted to call on its own.
 * @param editor The note's editor instance, or null while it isn't mounted yet.
 * @param noteId The note being reviewed.
 * @param reviews The note's currently loaded reviews, with their last-persisted anchors.
 */
export function useReviewAnchorSync(
  editor: Editor | null,
  noteId: string,
  reviews: ReviewRecord[],
): void {
  const { mutate: updateAnchor } = useUpdateReviewAnchor(noteId);
  const timeoutRef = useRef<ReturnType<typeof window.setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!editor) return undefined;

    const reconcile = () => {
      const state = getReviewAnchorsState(editor);
      if (!state) return;
      const anchorsById = new Map(state.anchors.map((anchor) => [anchor.reviewId, anchor]));

      for (const review of reviews) {
        const anchor = anchorsById.get(review.id);
        if (!anchor || anchor.removed) continue;

        if (anchor.from !== review.anchorFrom || anchor.to !== review.anchorTo) {
          updateAnchor({ reviewId: review.id, anchorFrom: anchor.from, anchorTo: anchor.to });
        }
      }
    };

    const onUpdate = () => {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(reconcile, SYNC_DEBOUNCE_MS);
    };

    editor.on('update', onUpdate);
    return () => {
      window.clearTimeout(timeoutRef.current);
      editor.off('update', onUpdate);
    };
  }, [editor, reviews, updateAnchor]);
}
