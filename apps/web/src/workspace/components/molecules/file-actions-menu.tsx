import { components } from '@/globals';
import { MoreHorizontal } from 'lucide-react';

interface FileActionsMenuProps {
  onRename: () => void;
  onMove: () => void;
  onDelete: () => void;
}

/** The "..." row menu: rename, move to another folder, or delete. */
export function FileActionsMenu({ onRename, onMove, onDelete }: FileActionsMenuProps) {
  return (
    <components.DropdownMenu>
      <components.DropdownMenuTrigger asChild>
        <components.Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          aria-label="More actions"
          onClick={(event) => event.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </components.Button>
      </components.DropdownMenuTrigger>
      <components.DropdownMenuContent
        align="end"
        onClick={(event) => event.stopPropagation()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <components.DropdownMenuItem onSelect={onRename}>Rename</components.DropdownMenuItem>
        <components.DropdownMenuItem onSelect={onMove}>Move to…</components.DropdownMenuItem>
        <components.DropdownMenuItem variant="destructive" onSelect={onDelete}>
          Delete
        </components.DropdownMenuItem>
      </components.DropdownMenuContent>
    </components.DropdownMenu>
  );
}
