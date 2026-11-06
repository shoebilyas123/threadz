import { api } from '@/globals';
import type { Editor } from '@tiptap/core';

/**
 * Uploads an image and inserts it into the editor.
 * @param editor The live editor instance.
 * @param file The image file to upload.
 * @param pos Position to insert at; omitted inserts at the current selection.
 */
export async function insertUploadedImage(editor: Editor, file: File, pos?: number): Promise<void> {
  const uploaded = await api.uploadImage(file, 'note');
  const chain = editor.chain().focus();
  if (pos === undefined) chain.setImage({ src: uploaded.url });
  else chain.insertContentAt(pos, { type: 'image', attrs: { src: uploaded.url } });
  chain.run();
}
