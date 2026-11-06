import { File, Folder } from 'lucide-react';
import { InlineNameInput } from './inline-name-input';

interface DraftRowProps {
  depth: number;
  kind: 'folder' | 'note';
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

export function DraftRow({ depth, kind, onConfirm, onCancel }: DraftRowProps) {
  const Icon = kind === 'folder' ? Folder : File;

  return (
    <div
      className="flex h-8 items-center gap-1.5 pr-2 text-sm"
      style={{ paddingLeft: `${depth * 16 + 8}px` }}
    >
      <span className="w-3.5 shrink-0" />
      <Icon
        className={
          kind === 'folder'
            ? 'text-primary size-4 shrink-0'
            : 'text-muted-foreground size-4 shrink-0'
        }
      />
      <InlineNameInput
        placeholder={kind === 'folder' ? 'Folder name' : 'Note name'}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    </div>
  );
}
