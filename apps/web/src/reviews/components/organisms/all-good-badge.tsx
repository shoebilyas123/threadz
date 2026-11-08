import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { getReviewAnchorsState } from '../../lib/review-anchors-extension';

/** Floats beside where a scan just finished with no findings, fading out on its own. */
export function AllGoodBadge({ editor }: { editor: Editor }) {
  const emptyResult = useEditorState({
    editor,
    selector: ({ editor: instance }) => getReviewAnchorsState(instance)?.emptyResult ?? null,
  });

  if (!emptyResult) return null;

  const coords = editor.view.coordsAtPos(emptyResult.to);

  return (
    <div
      className="text-muted-foreground pointer-events-none fixed z-30 text-xs underline underline-offset-4"
      style={{ left: coords.left + 4, top: coords.top - 20 }}
    >
      All good here!
    </div>
  );
}
