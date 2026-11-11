import { EditorContent, type Editor as TiptapEditor, useEditor } from '@tiptap/react';
import { type ClipboardEvent, type DragEvent, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { buildEditorExtensions } from '../../lib/editor-extensions';
import { getMarkdown } from '../../lib/get-markdown';
import { insertUploadedImage } from '../../lib/insert-image';

interface NoteEditorProps {
  initialContent: string;
  onChange: (markdown: string) => void;
  onEditor: (editor: TiptapEditor | null) => void;
}

function imageFiles(fileList: FileList | null): File[] {
  return Array.from(fileList ?? []).filter((file) => file.type.startsWith('image/'));
}

export function NoteEditor({ initialContent, onChange, onEditor }: NoteEditorProps) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    extensions: buildEditorExtensions(),
    content: initialContent,
    editorProps: {
      attributes: {
        class:
          'prose dark:prose-invert prose-sm sm:prose-base focus:outline-none max-w-none min-h-[60dvh] pb-24',
      },
    },
    onUpdate({ editor: instance }) {
      onChangeRef.current(getMarkdown(instance));
    },
  });

  useEffect(() => {
    onEditor(editor);
    return () => onEditor(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  const uploadAndInsert = async (file: File, pos?: number) => {
    if (!editor) return;
    try {
      await insertUploadedImage(editor, file, pos);
    } catch {
      toast.error('Could not upload that image');
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const files = imageFiles(event.dataTransfer.files);
    if (files.length === 0 || !editor) return;
    event.preventDefault();
    const coords = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
    for (const file of files) void uploadAndInsert(file, coords?.pos);
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const files = imageFiles(event.clipboardData.files);
    if (files.length === 0) return;
    event.preventDefault();
    for (const file of files) void uploadAndInsert(file);
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(event) => event.preventDefault()}
      onPaste={handlePaste}
      data-testid="note-editor"
    >
      <EditorContent editor={editor} />
    </div>
  );
}
