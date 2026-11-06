import { components } from '@/globals';
import { FilePlus, FolderPlus, Plus, Sparkles } from 'lucide-react';

interface SidebarHeaderProps {
  canCreateNote: boolean;
  onNewFolder: () => void;
  onNewNote: () => void;
}

export function SidebarHeader({ canCreateNote, onNewFolder, onNewNote }: SidebarHeaderProps) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between px-3">
      <span className="flex items-center gap-2 text-sm font-semibold">
        <span className="bg-review-analyzing text-primary inline-flex size-6 items-center justify-center rounded-md">
          <Sparkles className="size-3.5" />
        </span>
        Brainstormer
      </span>

      <components.DropdownMenu>
        <components.DropdownMenuTrigger asChild>
          <components.Button variant="ghost" size="icon" className="size-7" aria-label="Create new">
            <Plus className="size-4" />
          </components.Button>
        </components.DropdownMenuTrigger>
        <components.DropdownMenuContent align="end" className="w-52">
          <components.DropdownMenuItem onSelect={onNewNote} disabled={!canCreateNote}>
            <FilePlus />
            {canCreateNote ? 'New Note' : 'New Note (select a folder)'}
          </components.DropdownMenuItem>
          <components.DropdownMenuItem onSelect={onNewFolder}>
            <FolderPlus />
            New Folder
          </components.DropdownMenuItem>
        </components.DropdownMenuContent>
      </components.DropdownMenu>
    </div>
  );
}
