import { components, lib } from '@/globals';
import {
  DndContext,
  type DragEndEvent,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { useTreeMutations } from '../../hooks/use-tree-mutations';
import { useTree } from '../../hooks/use-tree';
import {
  type TreeItem,
  buildTree,
  folderDescendantIds,
  targetFolderId,
} from '../../lib/build-tree';
import type { SelectedItem } from '../../types/tree';
import { DraftRow } from '../molecules/draft-row';
import { RootDropzone } from '../molecules/root-dropzone';
import { SidebarHeader } from '../molecules/sidebar-header';
import { TreeRow } from './tree-row';

interface DragData {
  kind: 'folder' | 'note';
  id: string;
}

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const { data: tree, isPending } = useTree();
  const mutations = useTreeMutations();

  const [selected, setSelected] = useState<SelectedItem>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState<{
    kind: 'folder' | 'note';
    parentId: string | null;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TreeItem | null>(null);
  const [dragged, setDragged] = useState<DragData | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
  );

  const items = useMemo(() => (tree ? buildTree(tree) : []), [tree]);

  const invalidDropIds = useMemo(() => {
    if (!tree || dragged?.kind !== 'folder') return new Set<string>();
    const ids = folderDescendantIds(tree.folders, dragged.id);
    ids.add(dragged.id);
    return ids;
  }, [tree, dragged]);

  const target = tree ? targetFolderId(tree, selected) : null;

  const expandChain = (folderId: string | null) => {
    if (!folderId || !tree) return;
    setExpandedIds((current) => {
      const next = new Set(current);
      let cursor: string | null = folderId;
      const byId = new Map(tree.folders.map((folder) => [folder.id, folder]));
      while (cursor) {
        next.add(cursor);
        cursor = byId.get(cursor)?.parentId ?? null;
      }
      return next;
    });
  };

  const handleNewFolder = () => {
    expandChain(target);
    setCreating({ kind: 'folder', parentId: target });
  };

  const handleNewNote = () => {
    if (target === null) return;
    expandChain(target);
    setCreating({ kind: 'note', parentId: target });
  };

  const handleConfirmCreate = (name: string) => {
    if (!creating) return;
    if (creating.kind === 'folder') {
      mutations.createFolder.mutate({ name, parentId: creating.parentId });
    } else if (creating.parentId) {
      mutations.createNote.mutate({ name, folderId: creating.parentId });
    }
    setCreating(null);
  };

  const handleConfirmRename = (item: TreeItem, name: string) => {
    if (item.kind === 'folder') mutations.updateFolder.mutate({ id: item.id, changes: { name } });
    else mutations.updateNote.mutate({ id: item.id, changes: { name } });
    setEditingId(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'folder') mutations.deleteFolder.mutate(deleteTarget.id);
    else mutations.deleteNote.mutate(deleteTarget.id);
    if (selected?.id === deleteTarget.id) setSelected(null);
    setDeleteTarget(null);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as DragData | undefined;
    if (data) setDragged(data);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const data = event.active.data.current as DragData | undefined;
    setDragged(null);
    if (!data || !event.over) return;

    const overId = String(event.over.id);
    const parentId = overId === 'root' ? null : overId.replace(/^folder:/, '');

    if (data.kind === 'folder') {
      if (parentId === data.id) return;
      if (parentId !== null && invalidDropIds.has(parentId)) return;
      mutations.updateFolder.mutate({ id: data.id, changes: { parentId } });
    } else if (parentId !== null) {
      mutations.updateNote.mutate({ id: data.id, changes: { folderId: parentId } });
    }
  };

  const actions = {
    selectedId: selected?.id ?? null,
    editingId,
    expandedIds,
    draggedId: dragged?.id ?? null,
    invalidDropIds,
    creating,
    onSelect: (item: TreeItem) => setSelected({ type: item.kind, id: item.id }),
    onToggleExpand: (id: string) =>
      setExpandedIds((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    onStartRename: (id: string) => setEditingId(id),
    onCancelRename: () => setEditingId(null),
    onConfirmRename: handleConfirmRename,
    onRequestDelete: (item: TreeItem) => setDeleteTarget(item),
    onConfirmCreate: handleConfirmCreate,
    onCancelCreate: () => setCreating(null),
    onNavigate,
  };

  return (
    <div className={lib.cn('bg-card flex h-full flex-col', className)}>
      <SidebarHeader
        canCreateNote={target !== null}
        onNewFolder={handleNewFolder}
        onNewNote={handleNewNote}
      />

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1.5 pb-1">
          {isPending ? (
            <div className="space-y-1 p-2">
              <components.Skeleton className="h-7 w-full" />
              <components.Skeleton className="h-7 w-3/4" />
              <components.Skeleton className="h-7 w-5/6" />
            </div>
          ) : (
            <>
              {creating && creating.parentId === null ? (
                <DraftRow
                  depth={0}
                  kind={creating.kind}
                  onConfirm={handleConfirmCreate}
                  onCancel={() => setCreating(null)}
                />
              ) : null}
              {items.length === 0 && !creating ? (
                <p className="text-muted-foreground px-2 py-6 text-center text-sm">
                  No folders yet. Use + to create one.
                </p>
              ) : (
                items.map((item) => (
                  <TreeRow key={item.id} item={item} depth={0} actions={actions} />
                ))
              )}
            </>
          )}
          <RootDropzone disabled={!dragged || dragged.kind === 'note'} />
        </div>
      </DndContext>

      <div className="border-border shrink-0 border-t p-1.5">
        <components.UserMenu />
      </div>

      <components.AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <components.AlertDialogContent>
          <components.AlertDialogHeader>
            <components.AlertDialogTitle>
              Delete {deleteTarget?.kind === 'folder' ? 'folder' : 'note'}?
            </components.AlertDialogTitle>
            <components.AlertDialogDescription>
              {deleteTarget?.kind === 'folder'
                ? `"${deleteTarget.name}" and everything inside it will be deleted. This cannot be undone.`
                : `"${deleteTarget?.name}" will be deleted. This cannot be undone.`}
            </components.AlertDialogDescription>
          </components.AlertDialogHeader>
          <components.AlertDialogFooter>
            <components.AlertDialogCancel>Cancel</components.AlertDialogCancel>
            <components.AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </components.AlertDialogAction>
          </components.AlertDialogFooter>
        </components.AlertDialogContent>
      </components.AlertDialog>
    </div>
  );
}
