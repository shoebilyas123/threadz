import { api } from '@/globals';
import { AUTO_REVIEW_MIN_NEW_WORDS, countWords, type ReviewSettings } from '@brainstormer/shared';
import { useQueryClient } from '@tanstack/react-query';
import type { Editor } from '@tiptap/core';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createReview, reviewsKey, usageKey } from '../api/reviews';
import {
  addReviewAnchor,
  getReviewAnchorsState,
  setPendingRange,
  setReviewCheckpoint,
} from '../lib/review-anchors-extension';

/**
 * Drives the Auto review loop: every interval, reviews the new text since the last checkpoint
 * (skipping when there isn't enough of it or a call is already in flight), highlights it while
 * waiting, then saves the anchor and advances the checkpoint on success. Pauses on a 402 from
 * the quota check rather than retrying.
 * @param editor The note's editor instance, or null while it isn't mounted yet.
 * @param noteId The note being reviewed.
 * @param settings The user's review settings, or null while they're loading.
 * @returns Whether the loop is paused for quota, and a function to resume it.
 */
export function useAutoReview(
  editor: Editor | null,
  noteId: string,
  settings: ReviewSettings | null,
) {
  const queryClient = useQueryClient();
  const [paused, setPaused] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!editor || !settings || settings.mode !== 'AUTO' || paused) return undefined;

    const tick = async () => {
      if (inFlight.current) return;
      const state = getReviewAnchorsState(editor);
      if (!state) return;

      const end = editor.state.doc.content.size;
      const checkpoint = Math.min(state.checkpoint, end);
      if (checkpoint >= end) return;

      const text = editor.state.doc.textBetween(checkpoint, end, '\n', '\n');
      if (countWords(text) < AUTO_REVIEW_MIN_NEW_WORDS) return;

      inFlight.current = true;
      setPendingRange(editor, { from: checkpoint, to: end });

      try {
        const result = await createReview({
          noteId,
          kind: 'AUTO',
          anchorFrom: checkpoint,
          anchorTo: end,
          text,
          types: settings.types,
        });
        setReviewCheckpoint(editor, end);
        if (result.review) {
          addReviewAnchor(editor, { reviewId: result.review.id, from: checkpoint, to: end });
        }
        void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) });
        void queryClient.invalidateQueries({ queryKey: usageKey });
      } catch (error) {
        if (error instanceof api.ApiError && error.status === 402) {
          setPaused(true);
          toast.error('Monthly review limit reached');
        } else {
          toast.error('Auto-review failed, will retry');
        }
      } finally {
        setPendingRange(editor, null);
        inFlight.current = false;
      }
    };

    const interval = setInterval(() => void tick(), settings.intervalSec * 1000);
    return () => clearInterval(interval);
  }, [editor, noteId, settings, paused, queryClient]);

  return { paused, resume: () => setPaused(false) };
}
