import { countWords } from '@brainstormer/shared';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

export function WordCount({ editor }: { editor: Editor | null }) {
  const words = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? countWords(instance.getText()) : 0),
  });

  return (
    <span className="text-muted-foreground px-2 text-xs tabular-nums">{words ?? 0} words</span>
  );
}
