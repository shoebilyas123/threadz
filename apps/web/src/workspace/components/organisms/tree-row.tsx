import { components } from '@/globals';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { ChevronRight, File, Folder, FolderOpen } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import type { TreeItem } from '../../lib/build-tree';
import { DraftRow } from '../molecules/draft-row';
import { InlineNameInput } from '../molecules/inline-name-input';

export interface TreeRowActions {
  selectedId: string | null;
  editingId: string | null;
  expandedIds: Set<string>;
  draggedId: string | null;
  invalidDropIds: Set<string>;
  creating: { kind: 'folder' | 'note'; parentId: string | null } | null;
  onSelect: (item: TreeItem) => void;
  onToggleExpand: (id: string) => void;
  onStartRename: (id: string) => void;
  onCancelRename: () => void;
  onConfirmRename: (item: TreeItem, name: string) => void;
  onRequestDelete: (item: TreeItem) => void;
  onConfirmCreate: (name: string) => void;
  onCancelCreate: () => void;
  onNavigate?: () => void;
}

interface TreeRowProps {
  item: TreeItem;
  depth: number;
  actions: TreeRowActions;
}

export function TreeRow({ item, depth, actions }: TreeRowProps) {
  const navigate = useNavigate();
  const isFolder = item.kind === 'folder';
  const isSelected = actions.selectedId === item.id;
  const isEditing = actions.editingId === item.id;
  const isExpanded = isFolder && actions.expandedIds.has(item.id);
  const isDragged = actions.draggedId === item.id;

  const {
    setNodeRef: setDragRef,
    listeners,
    attributes,
  } = useDraggable({
    id: `item:${item.id}`,
    data: { kind: item.kind, id: item.id },
    disabled: isEditing,
  });
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `folder:${item.id}`,
    disabled: !isFolder || actions.invalidDropIds.has(item.id),
  });
  const dropReady = isFolder && isOver;

  const handleActivate = () => {
    actions.onSelect(item);
    if (isFolder) {
      actions.onToggleExpand(item.id);
    } else {
      void navigate(`/notes/${item.id}`);
      actions.onNavigate?.();
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleActivate();
    }
  };

  const row = (
    <div
      ref={(node) => {
        setDragRef(node);
        if (isFolder) setDropRef(node);
      }}
      {...listeners}
      {...attributes}
      role="treeitem"
      aria-selected={isSelected}
      aria-expanded={isFolder ? isExpanded : undefined}
      tabIndex={isEditing ? -1 : 0}
      style={{ paddingLeft: `${depth * 16 + 8}px`, opacity: isDragged ? 0.4 : 1 }}
      data-selected={isSelected ? '' : undefined}
      data-drop-ready={dropReady ? '' : undefined}
      className="text-foreground/90 hover:bg-accent data-[drop-ready]:bg-primary/15 data-[drop-ready]:outline-primary/50 data-[selected]:bg-accent focus-visible:ring-ring group flex h-8 min-w-0 cursor-pointer touch-none items-center gap-1.5 rounded-sm pr-2 text-sm select-none focus-visible:ring-2 focus-visible:outline-none data-[drop-ready]:outline-1"
      onClick={isEditing ? undefined : handleActivate}
      onKeyDown={isEditing ? undefined : handleKeyDown}
    >
      {isFolder ? (
        <ChevronRight
          className={`text-muted-foreground size-3.5 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
        />
      ) : (
        <span className="w-3.5 shrink-0" />
      )}

      {isFolder ? (
        isExpanded ? (
          <FolderOpen className="text-primary size-4 shrink-0" />
        ) : (
          <Folder className="text-primary size-4 shrink-0" />
        )
      ) : (
        <File className="text-muted-foreground size-4 shrink-0" />
      )}

      {isEditing ? (
        <InlineNameInput
          initialValue={item.name}
          placeholder={isFolder ? 'Folder name' : 'Note name'}
          onConfirm={(name) => actions.onConfirmRename(item, name)}
          onCancel={actions.onCancelRename}
        />
      ) : (
        <span className="truncate">{item.name}</span>
      )}
    </div>
  );

  return (
    <div>
      <components.ContextMenu>
        <components.ContextMenuTrigger asChild>{row}</components.ContextMenuTrigger>
        <components.ContextMenuContent className="w-44">
          <components.ContextMenuItem onSelect={() => actions.onStartRename(item.id)}>
            Rename
          </components.ContextMenuItem>
          <components.ContextMenuSeparator />
          <components.ContextMenuItem
            variant="destructive"
            onSelect={() => actions.onRequestDelete(item)}
          >
            Delete
          </components.ContextMenuItem>
        </components.ContextMenuContent>
      </components.ContextMenu>

      {isFolder && isExpanded ? (
        <>
          {actions.creating && actions.creating.parentId === item.id ? (
            <DraftRow
              depth={depth + 1}
              kind={actions.creating.kind}
              onConfirm={actions.onConfirmCreate}
              onCancel={actions.onCancelCreate}
            />
          ) : null}
          {item.children.map((child) => (
            <TreeRow key={child.id} item={child} depth={depth + 1} actions={actions} />
          ))}
        </>
      ) : null}
    </div>
  );
}
