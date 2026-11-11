import { components } from '@/globals';
import { ChevronRight, FilePlus, FolderPlus, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTree } from '../../hooks/use-tree';
import { useTreeMutations } from '../../hooks/use-tree-mutations';
import {
  type FolderContentItem,
  folderChildren,
  folderDescendantIds,
  folderPath,
} from '../../lib/build-tree';
import { formatSize } from '../../lib/format-size';
import { FileActionsMenu } from '../molecules/file-actions-menu';
import { FileIcon } from '../molecules/file-icon';
import { InlineNameInput } from '../molecules/inline-name-input';
import { MoveToFolderSheet } from '../molecules/move-to-folder-sheet';

interface AllFilesProps {
  folderId: string | null;
}

/** The file-manager table: breadcrumb, search, create, and per-row rename/move/delete. */
export function AllFiles({ folderId }: AllFilesProps) {
  const { data: tree, isPending } = useTree();
  const mutations = useTreeMutations();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState<'folder' | 'note' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [movingItem, setMovingItem] = useState<{ kind: 'folder' | 'note'; id: string } | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<FolderContentItem | null>(null);

  const items = useMemo(() => {
    if (!tree) return [];
    const all = folderChildren(tree, folderId);
    const needle = search.trim().toLowerCase();
    return needle ? all.filter((item) => item.name.toLowerCase().includes(needle)) : all;
  }, [tree, folderId, search]);

  const breadcrumb = tree ? folderPath(tree.folders, folderId) : [];

  const excludeIds = useMemo(() => {
    if (!tree || !movingItem || movingItem.kind !== 'folder') return new Set<string>();
    const ids = folderDescendantIds(tree.folders, movingItem.id);
    ids.add(movingItem.id);
    return ids;
  }, [tree, movingItem]);

  const openItem = (item: FolderContentItem) => {
    void navigate(item.kind === 'folder' ? `/app/folders/${item.id}` : `/notes/${item.id}`);
  };

  const handleCreate = (name: string) => {
    if (creating === 'folder') mutations.createFolder.mutate({ name, parentId: folderId });
    else if (creating === 'note') mutations.createNote.mutate({ name, folderId });
    setCreating(null);
  };

  const handleRename = (item: FolderContentItem, name: string) => {
    if (item.kind === 'folder') mutations.updateFolder.mutate({ id: item.id, changes: { name } });
    else mutations.updateNote.mutate({ id: item.id, changes: { name } });
    setEditingId(null);
  };

  const handleMove = (targetFolderId: string | null) => {
    if (!movingItem) return;
    if (movingItem.kind === 'folder') {
      mutations.updateFolder.mutate({ id: movingItem.id, changes: { parentId: targetFolderId } });
    } else {
      mutations.updateNote.mutate({ id: movingItem.id, changes: { folderId: targetFolderId } });
    }
    setMovingItem(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'folder') mutations.deleteFolder.mutate(deleteTarget.id);
    else mutations.deleteNote.mutate(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      {breadcrumb.length > 0 ? (
        <nav className="text-muted-foreground flex flex-wrap items-center gap-1 text-sm">
          <button
            type="button"
            onClick={() => void navigate('/app')}
            className="hover:text-foreground"
          >
            Home
          </button>
          {breadcrumb.map((folder, index) => (
            <span key={folder.id} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" />
              {index === breadcrumb.length - 1 ? (
                <span className="text-foreground font-medium">{folder.name}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => void navigate(`/app/folders/${folder.id}`)}
                  className="hover:text-foreground"
                >
                  {folder.name}
                </button>
              )}
            </span>
          ))}
        </nav>
      ) : null}

      <div className="flex items-center gap-2">
        <p className="text-muted-foreground text-sm font-medium">All files</p>
        <div className="relative ml-4 w-full max-w-sm">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <components.Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            className="pl-9"
          />
        </div>

        <components.DropdownMenu>
          <components.DropdownMenuTrigger asChild>
            <components.Button size="sm" className="ml-auto gap-1.5">
              <Plus className="size-4" />
              New
            </components.Button>
          </components.DropdownMenuTrigger>
          <components.DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <components.DropdownMenuItem onSelect={() => setCreating('note')}>
              <FilePlus />
              New Note
            </components.DropdownMenuItem>
            <components.DropdownMenuItem onSelect={() => setCreating('folder')}>
              <FolderPlus />
              New Folder
            </components.DropdownMenuItem>
          </components.DropdownMenuContent>
        </components.DropdownMenu>
      </div>

      {isPending ? (
        <div className="space-y-2">
          <components.Skeleton className="h-10 w-full" />
          <components.Skeleton className="h-10 w-full" />
          <components.Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <components.Table>
          <components.TableHeader>
            <components.TableRow className="hover:bg-transparent">
              <components.TableHead>Name</components.TableHead>
              <components.TableHead>Last modified</components.TableHead>
              <components.TableHead>Size</components.TableHead>
              <components.TableHead className="w-10" />
            </components.TableRow>
          </components.TableHeader>
          <components.TableBody>
            {creating ? (
              <components.TableRow className="hover:bg-transparent">
                <components.TableCell colSpan={4}>
                  <div className="flex items-center gap-2">
                    <FileIcon kind={creating} />
                    <InlineNameInput
                      placeholder={creating === 'folder' ? 'Folder name' : 'Note name'}
                      onConfirm={handleCreate}
                      onCancel={() => setCreating(null)}
                    />
                  </div>
                </components.TableCell>
              </components.TableRow>
            ) : null}

            {items.length === 0 && !creating ? (
              <components.TableRow className="hover:bg-transparent">
                <components.TableCell
                  colSpan={4}
                  className="text-muted-foreground py-10 text-center"
                >
                  {search ? 'No matches' : 'Nothing here yet'}
                </components.TableCell>
              </components.TableRow>
            ) : null}

            {items.map((item) =>
              editingId === item.id ? (
                <components.TableRow key={item.id} className="hover:bg-transparent">
                  <components.TableCell colSpan={4}>
                    <div className="flex items-center gap-2">
                      <FileIcon kind={item.kind} />
                      <InlineNameInput
                        initialValue={item.name}
                        placeholder={item.kind === 'folder' ? 'Folder name' : 'Note name'}
                        onConfirm={(name) => handleRename(item, name)}
                        onCancel={() => setEditingId(null)}
                      />
                    </div>
                  </components.TableCell>
                </components.TableRow>
              ) : (
                <components.TableRow
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => openItem(item)}
                >
                  <components.TableCell>
                    <span className="flex items-center gap-2">
                      <FileIcon kind={item.kind} />
                      <span className="truncate">{item.name}</span>
                    </span>
                  </components.TableCell>
                  <components.TableCell className="text-muted-foreground text-xs">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </components.TableCell>
                  <components.TableCell className="text-muted-foreground text-xs">
                    {item.kind === 'note' ? formatSize(item.size) : '—'}
                  </components.TableCell>
                  <components.TableCell>
                    <FileActionsMenu
                      onRename={() => setEditingId(item.id)}
                      onMove={() => setMovingItem({ kind: item.kind, id: item.id })}
                      onDelete={() => setDeleteTarget(item)}
                    />
                  </components.TableCell>
                </components.TableRow>
              ),
            )}
          </components.TableBody>
        </components.Table>
      )}

      {tree ? (
        <MoveToFolderSheet
          open={movingItem !== null}
          onOpenChange={(open) => {
            if (!open) setMovingItem(null);
          }}
          folders={tree.folders}
          excludeIds={excludeIds}
          onSelect={handleMove}
        />
      ) : null}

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
              onClick={handleDelete}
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
