import { components } from '@/globals';
import type { FolderNode } from '../../types/tree';
import { folderPath } from '../../lib/build-tree';

interface MoveToFolderSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folders: FolderNode[];
  excludeIds: Set<string>;
  onSelect: (folderId: string | null) => void;
}

function displayPath(folders: FolderNode[], folder: FolderNode): string {
  return folderPath(folders, folder.id)
    .map((f) => f.name)
    .join(' / ');
}

/** Side-panel folder picker for "Move to…" - lists every folder the item can legally move into. */
export function MoveToFolderSheet({
  open,
  onOpenChange,
  folders,
  excludeIds,
  onSelect,
}: MoveToFolderSheetProps) {
  const options = folders.filter((folder) => !excludeIds.has(folder.id));

  const choose = (folderId: string | null) => {
    onSelect(folderId);
    onOpenChange(false);
  };

  return (
    <components.Sheet open={open} onOpenChange={onOpenChange}>
      <components.SheetContent side="right" className="flex flex-col gap-0 p-0">
        <components.SheetHeader>
          <components.SheetTitle>Move to…</components.SheetTitle>
        </components.SheetHeader>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          <button
            type="button"
            onClick={() => choose(null)}
            className="hover:bg-accent w-full rounded-sm px-3 py-2 text-left text-sm"
          >
            Root
          </button>
          {options.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => choose(folder.id)}
              className="hover:bg-accent w-full truncate rounded-sm px-3 py-2 text-left text-sm"
            >
              {displayPath(folders, folder)}
            </button>
          ))}
        </div>
      </components.SheetContent>
    </components.Sheet>
  );
}
