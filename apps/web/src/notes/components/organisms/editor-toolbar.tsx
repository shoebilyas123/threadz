import { Hooks as reviewHooks, components as reviews } from '@/reviews';
import type { Editor } from '@tiptap/core';
import { WordCount } from '../molecules/word-count';
import { InsertMenu } from './insert-menu';

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  const { settings } = reviewHooks.useReviewSettings();
  const usage = reviewHooks.useUsage();
  const unitsLeft = usage.data ? Math.max(usage.data.unitsCap - usage.data.unitsUsed, 0) : null;

  return (
    <div className="pointer-events-none sticky bottom-4 z-10 flex justify-center px-4">
      <div className="bg-card border-border shadow-floating pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-1">
        <InsertMenu editor={editor} />
        <span className="bg-border h-5 w-px" />
        {settings ? (
          <span className="text-muted-foreground px-1 text-xs font-medium">
            {settings.mode === 'AUTO' ? 'Auto' : 'Manual'}
          </span>
        ) : null}
        <WordCount editor={editor} />
        {unitsLeft !== null ? (
          <span className="text-muted-foreground px-1 text-xs tabular-nums">
            {unitsLeft} units left
          </span>
        ) : null}
        <reviews.ReviewSettingsMenu />
      </div>
    </div>
  );
}
