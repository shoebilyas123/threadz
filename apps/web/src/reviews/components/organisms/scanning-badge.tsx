import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { getReviewAnchorsState } from '../../lib/review-anchors-extension';

/** Floats beside the end of the text currently being reviewed while a scan is in flight. */
export function ScanningBadge({ editor }: { editor: Editor }) {
  const pending = useEditorState({
    editor,
    selector: ({ editor: instance }) => getReviewAnchorsState(instance)?.pending ?? null,
  });

  if (!pending || pending.to <= pending.from) return null;

  const coords = editor.view.coordsAtPos(pending.to);

  return (
    <div
      className="bg-card border-border text-muted-foreground shadow-popover pointer-events-none fixed z-30 flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs"
      style={{ left: coords.left + 4, top: coords.top - 28 }}
    >
      <span className="review-box-bounce bg-primary block size-2.5 rounded-sm" />
      <span>Review...</span>
    </div>
  );
}
