import { REVIEW_TYPE_LABELS, type ReviewType } from '@brainstormer/shared';
import { Sparkles } from 'lucide-react';
import type { AskOutputPayload, ReviewOutputPayload, ReviewRecord } from '../../types/review';

const SECTION_ORDER: ReviewType[] = ['FACT_CHECK', 'MISLEADING', 'WRONG_ASSUMPTION', 'SUGGESTION'];

type ReviewOutputListKey = Exclude<keyof ReviewOutputPayload, 'summary'>;

const SECTION_KEY: Record<ReviewType, ReviewOutputListKey> = {
  FACT_CHECK: 'factCheck',
  MISLEADING: 'misleading',
  WRONG_ASSUMPTION: 'wrongAssumptions',
  SUGGESTION: 'suggestions',
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** Renders a saved review as a gutter/list card, with per-type sections or a plain Q&A layout. */
export function CommentCard({ review, removed }: { review: ReviewRecord; removed: boolean }) {
  const isAsk = review.kind === 'ASK';
  const output = review.output;

  return (
    <div className="bg-card border-border rounded-xl border p-3 text-sm shadow-popover">
      <div className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs">
        <Sparkles className="size-3.5" />
        <span className="font-medium">{isAsk ? 'Ask AI' : 'Review'}</span>
        <span>· {formatTime(review.createdAt)}</span>
      </div>

      {removed ? <p className="text-muted-foreground mb-2 text-xs italic">Text removed</p> : null}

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
    </div>
  );
}
