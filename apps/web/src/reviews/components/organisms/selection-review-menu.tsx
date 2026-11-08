import { components, lib } from '@/globals';
import { Hooks as LlmSettingsHooks, lib as llmSettingsLib } from '@/llm-settings';
import {
  MANUAL_REVIEW_WORD_LIMIT,
  countWords,
  isLocalUrl,
  type ReviewSettings,
} from '@brainstormer/shared';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { Sparkles } from 'lucide-react';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useManualReview } from '../../hooks/use-manual-review';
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
  const overLimit = words > MANUAL_REVIEW_WORD_LIMIT;
  const coords = editor.view.coordsAtPos(to);
  const local = byoConfig?.enabled && isLocalUrl(byoConfig.baseUrl) ? byoConfig : null;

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
              onClick={() => void runAsk()}
            >
              Ask
            </components.Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <components.Button
            variant="ghost"
            size="xs"
            disabled={overLimit || mutation.isPending}
            onClick={() => void runReview()}
          >
            Review now
          </components.Button>
          <components.Button
            variant="ghost"
            size="xs"
            disabled={overLimit || mutation.isPending}
            onClick={() => setAsking(true)}
          >
            <Sparkles />
            Ask AI
          </components.Button>
          {overLimit ? (
            <span className="text-destructive px-1 text-xs">
              {words}/{MANUAL_REVIEW_WORD_LIMIT} words
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
