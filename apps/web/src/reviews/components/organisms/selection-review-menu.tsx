import { Hooks as BillingHooks, components as billingComponents } from '@/billing';
import { components, lib } from '@/globals';
import { Hooks as LlmSettingsHooks, lib as llmSettingsLib } from '@/llm-settings';
import { countWords, isLocalUrl, type ReviewSettings, reviewUnits } from '@brainstormer/shared';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { Sparkles } from 'lucide-react';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useManualReview } from '../../hooks/use-manual-review';
import { useReviews } from '../../hooks/use-reviews';
import { buildLocalReviewContext } from '../../lib/local-review-context';
import { reviewCostZone } from '../../lib/review-cost-zone';
import {
  addReviewAnchor,
  setEmptyResult,
  setPendingRange,
} from '../../lib/review-anchors-extension';

// How long the "All good here!" badge stays up before fading out on its own.
const EMPTY_RESULT_DURATION_MS = 4000;

interface Props {
  editor: Editor;
  noteId: string;
  settings: ReviewSettings | null;
  summaryRef: MutableRefObject<string | null>;
}

/**
 * Floats below a non-empty selection in Manual mode, offering "Review now" and "Ask AI".
 * Positioned from the editor's own view coordinates rather than a Tiptap bubble-menu extension.
 * Runs the call in this browser when a local BYO provider is enabled, otherwise lets the server
 * decide between the built-in model and a cloud BYO provider.
 */
export function SelectionReviewMenu({ editor, noteId, settings, summaryRef }: Props) {
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const mutation = useManualReview(noteId);
  const { data: reviews } = useReviews(noteId);
  const usage = BillingHooks.useUsage();
  const [confirming, setConfirming] = useState<(() => Promise<void>) | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const { data: byoConfig } = LlmSettingsHooks.useByoConfig();

  useEffect(() => {
    if (asking) questionRef.current?.focus();
  }, [asking]);

  const selection = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const { from, to, empty } = instance.state.selection;
      return { from, to, empty };
    },
  });

  if (!settings || settings.mode !== 'MANUAL' || !selection || selection.empty) return null;

  const { from, to } = selection;
  const text = editor.state.doc.textBetween(from, to, ' ');
  const words = countWords(text);
  const coords = editor.view.coordsAtPos(to);
  const local = byoConfig?.enabled && isLocalUrl(byoConfig.baseUrl) ? byoConfig : null;
  const context = buildLocalReviewContext(
    editor.state.doc.textBetween(0, from, '\n', '\n'),
    reviews,
  );

  const isMetered = !byoConfig?.enabled;
  const cost = reviewUnits(words);
  const remaining = usage.data ? usage.data.unitsCap - usage.data.unitsUsed : null;
  const unitsLeft = Math.max(remaining ?? 0, 0);
  const zone = isMetered && remaining !== null ? reviewCostZone(cost, remaining) : 'run';
  const unitWord = cost === 1 ? 'unit' : 'units';
  const costLabel = isMetered
    ? `Uses ${cost} ${unitWord}${zone === 'run' ? '' : ` · ${unitsLeft} left`}`
    : null;
  const costTone = {
    run: 'text-muted-foreground',
    confirm: 'text-foreground',
    upgrade: 'text-destructive',
  }[zone];

  const attempt = (action: () => Promise<void>) => {
    if (zone === 'upgrade') setUpgradeOpen(true);
    else if (zone === 'confirm') setConfirming(() => action);
    else void action();
  };

  const reset = () => {
    setAsking(false);
    setQuestion('');
  };

  const runReview = async () => {
    setPendingRange(editor, { from, to });
    try {
      const result = local
        ? await mutation.mutateAsync({
            noteId,
            kind: 'MANUAL',
            anchorFrom: from,
            anchorTo: to,
            text,
            types: settings.types,
            output: await llmSettingsLib.callLocalReview(local, {
              noteSummary: summaryRef.current,
              ...context,
              text,
              types: settings.types,
            }),
          })
        : await mutation.mutateAsync({
            noteId,
            kind: 'MANUAL',
            anchorFrom: from,
            anchorTo: to,
            text,
            types: settings.types,
          });

      summaryRef.current = result.summary;
      if (result.review) {
        addReviewAnchor(editor, { reviewId: result.review.id, from, to });
      } else {
        setEmptyResult(editor, { to });
        window.setTimeout(() => setEmptyResult(editor, null), EMPTY_RESULT_DURATION_MS);
      }
    } catch (error) {
      if (local) toast.error(error instanceof Error ? error.message : 'Local review failed');
    } finally {
      setPendingRange(editor, null);
      reset();
    }
  };

  const runAsk = async () => {
    const trimmedQuestion = question.trim();
    setPendingRange(editor, { from, to });
    try {
      const result = local
        ? await mutation.mutateAsync({
            noteId,
            kind: 'ASK',
            anchorFrom: from,
            anchorTo: to,
            text,
            question: trimmedQuestion,
            output: await llmSettingsLib.callLocalAsk(local, {
              noteSummary: summaryRef.current,
              priorBlocks: context.priorBlocks,
              text,
              question: trimmedQuestion,
            }),
          })
        : await mutation.mutateAsync({
            noteId,
            kind: 'ASK',
            anchorFrom: from,
            anchorTo: to,
            text,
            question: trimmedQuestion,
          });

      summaryRef.current = result.summary;
      if (result.review) addReviewAnchor(editor, { reviewId: result.review.id, from, to });
    } catch (error) {
      if (local) toast.error(error instanceof Error ? error.message : 'Local review failed');
    } finally {
      setPendingRange(editor, null);
      reset();
    }
  };

  return (
    <>
      <div
        className="fixed z-20 flex flex-col gap-2 rounded-sm border border-border bg-card p-2 shadow-popover"
        style={{ left: coords.left, top: coords.bottom + 8 }}
      >
        {asking ? (
          <div className="flex w-64 flex-col gap-2">
            <textarea
              ref={questionRef}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about the selected text…"
              rows={2}
              className={lib.cn(
                'resize-none rounded-sm border border-input bg-transparent p-2 text-sm outline-none',
                'focus-visible:ring-[3px] focus-visible:ring-ring/50',
              )}
            />
            <div className="flex justify-end gap-2">
              <components.Button variant="ghost" size="xs" onClick={reset}>
                Cancel
              </components.Button>
              <components.Button
                size="xs"
                disabled={mutation.isPending || !question.trim()}
                onClick={() => attempt(runAsk)}
              >
                Ask
              </components.Button>
            </div>
            {costLabel ? <span className={lib.cn('text-xs', costTone)}>{costLabel}</span> : null}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <components.Button
              variant="ghost"
              size="xs"
              disabled={mutation.isPending}
              onClick={() => attempt(runReview)}
            >
              Review now
            </components.Button>
            <components.Button
              variant="ghost"
              size="xs"
              disabled={mutation.isPending}
              onClick={() => setAsking(true)}
            >
              <Sparkles />
              Ask AI
            </components.Button>
            {costLabel ? (
              <span className={lib.cn('px-1 text-xs', costTone)}>{costLabel}</span>
            ) : null}
          </div>
        )}
      </div>

      <components.AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <components.AlertDialogContent>
          <components.AlertDialogHeader>
            <components.AlertDialogTitle>
              Use {cost} {unitWord}?
            </components.AlertDialogTitle>
            <components.AlertDialogDescription>
              This will use {cost} {unitWord} but you have {unitsLeft} left, so it goes over your
              allowance.
            </components.AlertDialogDescription>
          </components.AlertDialogHeader>
          <components.AlertDialogFooter>
            <components.AlertDialogCancel>Cancel</components.AlertDialogCancel>
            <components.AlertDialogAction
              onClick={() => {
                const action = confirming;
                setConfirming(null);
                if (action) void action();
              }}
            >
              Continue
            </components.AlertDialogAction>
          </components.AlertDialogFooter>
        </components.AlertDialogContent>
      </components.AlertDialog>

      <billingComponents.UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        unitsNeeded={cost}
        unitsLeft={unitsLeft}
      />
    </>
  );
}
