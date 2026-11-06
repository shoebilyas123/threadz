import { components as reviews } from '@/reviews';
import type { Editor } from '@tiptap/core';
import { WordCount } from '../molecules/word-count';
import { InsertMenu } from './insert-menu';

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  return (
    <div className="pointer-events-none sticky bottom-4 z-10 flex justify-center px-4">
      <div className="bg-card border-border shadow-floating pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-1">
        <InsertMenu editor={editor} />
        <span className="bg-border h-5 w-px" />
        <WordCount editor={editor} />
        <span className="bg-border h-5 w-px" />
        <reviews.ReviewControls />
      </div>
    </div>
  );
}
