import { components, lib } from '@/globals';
import { MANUAL_REVIEW_WORD_LIMIT, countWords, type ReviewSettings } from '@brainstormer/shared';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useManualReview } from '../../hooks/use-manual-review';
import { addReviewAnchor, setPendingRange } from '../../lib/review-anchors-extension';

interface Props {
  editor: Editor;
  noteId: string;
  settings: ReviewSettings | null;
}

/**
 * Floats below a non-empty selection in Manual mode, offering "Review now" and "Ask AI".
 * Positioned from the editor's own view coordinates rather than a Tiptap bubble-menu extension.
 */
export function SelectionReviewMenu({ editor, noteId, settings }: Props) {
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const mutation = useManualReview(noteId);
  const questionRef = useRef<HTMLTextAreaElement>(null);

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

  const reset = () => {
    setAsking(false);
    setQuestion('');
  };

  const run = async (input: Parameters<typeof mutation.mutateAsync>[0]) => {
    setPendingRange(editor, { from, to });
    try {
      const result = await mutation.mutateAsync(input);
      if (result.review) addReviewAnchor(editor, { reviewId: result.review.id, from, to });
    } catch {
      // The mutation's onError already surfaced a toast.
    } finally {
      setPendingRange(editor, null);
      reset();
    }
  };

  return (
    <div
      className="fixed z-20 flex flex-col gap-2 rounded-xl border border-border bg-card p-2 shadow-popover"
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
              'resize-none rounded-md border border-input bg-transparent p-2 text-sm outline-none',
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
              onClick={() =>
                void run({
                  noteId,
                  kind: 'ASK',
                  anchorFrom: from,
                  anchorTo: to,
                  text,
                  question: question.trim(),
                })
              }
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
            onClick={() =>
              void run({
                noteId,
                kind: 'MANUAL',
                anchorFrom: from,
                anchorTo: to,
                text,
                types: settings.types,
              })
            }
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
