import { api as billingApi } from '@/billing';
import { api } from '@/globals';
import { Hooks as LlmSettingsHooks, lib as llmSettingsLib } from '@/llm-settings';
import {
  AUTO_REVIEW_IDLE_RESET_MS,
  AUTO_REVIEW_MIN_NEW_WORDS,
  countWords,
  isLocalUrl,
  type ReviewSettings,
} from '@brainstormer/shared';
import { useQueryClient } from '@tanstack/react-query';
import type { Editor } from '@tiptap/core';
import { Selection } from '@tiptap/pm/state';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { createLocalReview, createReview, reviewsKey } from '../api/reviews';
import type { ReviewRecord } from '../types/review';
import { buildLocalReviewContext } from '../lib/local-review-context';
import {
  addReviewAnchor,
  getReviewAnchorsState,
  setEmptyResult,
  setPendingRange,
  setReviewCheckpoint,
} from '../lib/review-anchors-extension';

// How long the "All good here!" badge stays up before fading out on its own.
const EMPTY_RESULT_DURATION_MS = 4000;

/**
 * Drives the Auto review loop: every interval, reviews the new text since the last checkpoint
 * (skipping when there isn't enough of it or a call is already in flight), highlights it while
 * waiting, then saves the anchor and advances the checkpoint on success. Pauses on a 402 from
 * the quota check rather than retrying. When a local BYO provider is enabled, the call runs in
 * this browser instead of the server, using and then updating the shared rolling summary.
 * @param editor The note's editor instance, or null while it isn't mounted yet.
 * @param noteId The note being reviewed.
 * @param settings The user's review settings, or null while they're loading.
 * @param summaryRef The note's current rolling summary, shared with Manual/Ask AI calls.
 * @returns Whether the loop is paused for quota, and a function to resume it.
 */
export function useAutoReview(
  editor: Editor | null,
  noteId: string,
  settings: ReviewSettings | null,
  summaryRef: MutableRefObject<string | null>,
) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [paused, setPaused] = useState(false);
  const inFlight = useRef(false);
  const { data: byoConfig } = LlmSettingsHooks.useByoConfig();

  useEffect(() => {
    if (!editor || !settings || settings.mode !== 'AUTO' || paused) return undefined;

    const tick = async () => {
      if (inFlight.current) return;
      const state = getReviewAnchorsState(editor);
      if (!state) return;

      // The cursor-reachable end of the doc, not `doc.content.size` - that points past the
      // last node's closing boundary, a position text can never actually be typed at. Setting
      // the checkpoint there would leave it permanently "before" wherever the user really types,
      // so the next tick's remap would drag it forward to match every edit, forever finding
      // nothing new to scan.
      const end = Selection.atEnd(editor.state.doc).to;
      const checkpoint = Math.min(state.checkpoint, end);
      if (checkpoint >= end) return;

      const text = editor.state.doc.textBetween(checkpoint, end, '\n', '\n');
      if (countWords(text) < AUTO_REVIEW_MIN_NEW_WORDS) return;

      inFlight.current = true;
      setPendingRange(editor, { from: checkpoint, to: end });
      const local = byoConfig?.enabled && isLocalUrl(byoConfig.baseUrl) ? byoConfig : null;

      try {
        const result = local
          ? await createLocalReview({
              noteId,
              kind: 'AUTO',
              anchorFrom: checkpoint,
              anchorTo: end,
              text,
              types: settings.types,
              output: await llmSettingsLib.callLocalReview(local, {
                noteSummary: summaryRef.current,
                ...buildLocalReviewContext(
                  editor.state.doc.textBetween(0, checkpoint, '\n', '\n'),
                  queryClient.getQueryData<ReviewRecord[]>(reviewsKey(noteId)),
                ),
                text,
                types: settings.types,
              }),
            })
          : await createReview({
              noteId,
              kind: 'AUTO',
              anchorFrom: checkpoint,
              anchorTo: end,
              text,
              types: settings.types,
            });

        summaryRef.current = result.summary;
        setReviewCheckpoint(editor, end);
        if (result.review) {
          addReviewAnchor(editor, { reviewId: result.review.id, from: checkpoint, to: end });
        } else {
          setEmptyResult(editor, { to: end });
          window.setTimeout(() => setEmptyResult(editor, null), EMPTY_RESULT_DURATION_MS);
        }
        void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) });
        void queryClient.invalidateQueries({ queryKey: billingApi.usageKey });
      } catch (error) {
        if (error instanceof api.ApiError && error.status === 402) {
          setPaused(true);
          toast.error('Monthly review limit reached', {
            action: { label: 'Upgrade', onClick: () => void navigate('/settings/billing') },
          });
        } else if (local && !(error instanceof api.ApiError)) {
          // Thrown by the browser's own call to the local provider, not by our API - show why.
          toast.error(error instanceof Error ? error.message : 'Local review failed, will retry');
        } else {
          toast.error('Auto-review failed, will retry');
        }
      } finally {
        setPendingRange(editor, null);
        inFlight.current = false;
      }
    };

    const intervalRef: { current: ReturnType<typeof setInterval> | undefined } = {
      current: undefined,
    };
    const idleTimeoutRef: { current: ReturnType<typeof window.setTimeout> | undefined } = {
      current: undefined,
    };

    const startInterval = () => {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => void tick(), settings.intervalSec * 1000);
    };

    const onUpdate = () => {
      clearInterval(intervalRef.current);
      window.clearTimeout(idleTimeoutRef.current);
      idleTimeoutRef.current = window.setTimeout(startInterval, AUTO_REVIEW_IDLE_RESET_MS);
    };

    startInterval();
    editor.on('update', onUpdate);

    return () => {
      clearInterval(intervalRef.current);
      window.clearTimeout(idleTimeoutRef.current);
      editor.off('update', onUpdate);
    };
  }, [editor, noteId, settings, paused, queryClient, byoConfig, summaryRef, navigate]);

  return { paused, resume: () => setPaused(false) };
}
