import { components } from '@/globals';
import type { Editor } from '@tiptap/core';
import {
  Code2,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Plus,
  Quote,
  Table2,
} from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';
import { insertUploadedImage } from '../../lib/insert-image';

interface InsertItem {
  label: string;
  icon: typeof Plus;
  action: (editor: Editor) => void;
}

const ITEMS: InsertItem[] = [
  {
    label: 'Heading 1',
    icon: Heading1,
    action: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    label: 'Heading 2',
    icon: Heading2,
    action: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    label: 'Heading 3',
    icon: Heading3,
    action: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  { label: 'Bullet list', icon: List, action: (e) => e.chain().focus().toggleBulletList().run() },
  {
    label: 'Numbered list',
    icon: ListOrdered,
    action: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  { label: 'Task list', icon: ListTodo, action: (e) => e.chain().focus().toggleTaskList().run() },
  { label: 'Quote', icon: Quote, action: (e) => e.chain().focus().toggleBlockquote().run() },
  { label: 'Code block', icon: Code2, action: (e) => e.chain().focus().toggleCodeBlock().run() },
  {
    label: 'Table',
    icon: Table2,
    action: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  { label: 'Divider', icon: Minus, action: (e) => e.chain().focus().setHorizontalRule().run() },
];

export function InsertMenu({ editor }: { editor: Editor | null }) {
  const fileInput = useRef<HTMLInputElement>(null);

  const addLink = () => {
    if (!editor) return;
    const url = window.prompt('Link URL');
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };

  const pickImage = () => fileInput.current?.click();

  const onFileChosen = async (file: File) => {
    if (!editor) return;
    try {
      await insertUploadedImage(editor, file);
    } catch {
      toast.error('Could not upload that image');
    }
  };

  return (
    <>
      <components.DropdownMenu>
        <components.DropdownMenuTrigger asChild>
          <components.Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Insert"
            disabled={!editor}
          >
            <Plus className="size-4" />
          </components.Button>
        </components.DropdownMenuTrigger>
        <components.DropdownMenuContent
          align="start"
          side="bottom"
          className="w-48"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          {ITEMS.map(({ label, icon: Icon, action }) => (
            <components.DropdownMenuItem
              key={label}
              onSelect={() => editor && action(editor)}
              disabled={!editor}
            >
              <Icon />
              {label}
            </components.DropdownMenuItem>
          ))}
          <components.DropdownMenuItem onSelect={pickImage} disabled={!editor}>
            <ImagePlus />
            Image
          </components.DropdownMenuItem>
          <components.DropdownMenuItem onSelect={addLink} disabled={!editor}>
            <Link2 />
            Link
          </components.DropdownMenuItem>
        </components.DropdownMenuContent>
      </components.DropdownMenu>

      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void onFileChosen(file);
        }}
      />
    </>
  );
}
