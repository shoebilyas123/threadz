import { lib } from '@/globals';
import { REVIEW_TYPE_LABELS, type ReviewType } from '@brainstormer/shared';
import { Minus, Sparkles, X } from 'lucide-react';
import type { AskOutputPayload, ReviewOutputPayload, ReviewRecord } from '../../types/review';

const SECTION_ORDER: ReviewType[] = ['FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION'];

type ReviewOutputListKey = Exclude<keyof ReviewOutputPayload, 'summary'>;

const SECTION_KEY: Record<ReviewType, ReviewOutputListKey> = {
  FACT_CHECK: 'factCheck',
  MISLEADING: 'misleading',
  WRONG_ASSUMPTION: 'wrongAssumptions',
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

interface Props {
  review: ReviewRecord;
  removed: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onDelete: () => void;
  /** Renders as plain flowing content for a Dialog, instead of its own floating card chrome. */
  insideModal?: boolean;
}

/**
 * Renders a saved review as a gutter/list card, with per-type sections or a plain Q&A layout.
 * Collapsed, it caps at 100px with a bottom fade and expands on click; expanded, it's a fixed
 * 240px with its content scrolling (no visible scrollbar) and only the top-right "−" button
 * collapses it again, so reading or selecting the text doesn't close it. Once its anchored text
 * is removed, a destructive cross lets the user delete the now-orphaned comment outright.
 */
export function CommentCard({
  review,
  removed,
  expanded,
  onToggleExpand,
  onDelete,
  insideModal = false,
}: Props) {
  const isAsk = review.kind === 'ASK';
  const output = review.output;

  const header = (
    <div className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs">
      <Sparkles className="size-3.5" />
      <span className="font-medium">{isAsk ? 'Ask AI' : 'Review'}</span>
      <span>· {formatTime(review.createdAt)}</span>
    </div>
  );

  const deleteButton = (
    <button
      type="button"
      onClick={onDelete}
      aria-label="Remove this comment"
      className="text-destructive hover:bg-destructive/10 flex size-6 items-center justify-center rounded-full"
    >
      <X className="size-3.5" />
    </button>
  );

  const body = (
    <>
      {removed ? (
        <p className="text-muted-foreground mb-2 flex items-center gap-2 text-xs italic">
          <span>Text removed</span>
          {insideModal ? deleteButton : null}
        </p>
      ) : null}

      {isAsk ? (
        <ul className="list-disc space-y-1 pl-4">
          {(output as AskOutputPayload).answer.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          {SECTION_ORDER.map((type) => {
            const lines = (output as ReviewOutputPayload)[SECTION_KEY[type]];
            if (lines.length === 0) return null;
            return (
              <div key={type}>
                <p className="text-primary mb-1 text-xs font-medium">{REVIEW_TYPE_LABELS[type]}</p>
                <ul className="list-disc space-y-1 pl-4">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </>
  );

  if (insideModal) {
    return (
      <div className="text-sm">
        {header}
        {body}
      </div>
    );
  }

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={false}
        className="review-comment-reveal bg-card border-border relative block max-h-[100px] w-full overflow-hidden rounded-sm border p-3 text-left text-sm shadow-popover"
      >
        {header}
        {body}
        <span className="from-card pointer-events-none absolute inset-x-0 bottom-0 h-10 rounded-b-sm bg-gradient-to-t to-transparent" />
      </button>
    );
  }

  return (
    <div
      aria-expanded={true}
      className="review-comment-reveal bg-card border-border relative h-[316px] rounded-sm border p-3 text-sm shadow-popover"
    >
      <div className="absolute top-2 right-2 flex items-center gap-1">
        {removed ? deleteButton : null}
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label="Collapse"
          className={lib.cn(
            'text-muted-foreground hover:bg-accent hover:text-foreground',
            'flex size-6 items-center justify-center rounded-full',
          )}
        >
          <Minus className="size-3.5" />
        </button>
      </div>
      <div className="scrollbar-hide h-full overflow-y-auto">
        {header}
        {body}
      </div>
    </div>
  );
}
