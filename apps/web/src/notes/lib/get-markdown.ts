import type { Editor } from '@tiptap/core';

interface MarkdownStorage {
  getMarkdown: () => string;
}

/**
 * Reads the current document as a Markdown string via the tiptap-markdown extension.
 * @param editor The live editor instance.
 * @returns The serialized Markdown.
 */
export function getMarkdown(editor: Editor): string {
  const storage = editor.storage as unknown as Record<string, MarkdownStorage | undefined>;
  const markdown = storage['markdown'];
  if (!markdown) throw new Error('The Markdown extension is not registered on this editor');
  return markdown.getMarkdown();
}
