import type { FolderNode, NoteNode, Tree } from '../types/tree';

export interface TreeFolderItem {
  kind: 'folder';
  id: string;
  name: string;
  parentId: string | null;
  children: TreeItem[];
}

export interface TreeNoteItem {
  kind: 'note';
  id: string;
  name: string;
  folderId: string | null;
}

export type TreeItem = TreeFolderItem | TreeNoteItem;

export type FolderContentItem =
  | { kind: 'folder'; id: string; name: string; updatedAt: string }
  | { kind: 'note'; id: string; name: string; updatedAt: string; size: number };

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

function byName<T extends { name: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => collator.compare(a.name, b.name));
}

/**
 * Turns the flat folder/note lists from the API into a nested tree.
 * @param tree Flat folders and notes for the signed-in user.
 * @returns Root-level items; each folder's children are folders (A-Z) then notes (A-Z).
 */
export function buildTree(tree: Tree): TreeItem[] {
  const childFolders = new Map<string | null, FolderNode[]>();
  for (const folder of tree.folders) {
    const siblings = childFolders.get(folder.parentId) ?? [];
    siblings.push(folder);
    childFolders.set(folder.parentId, siblings);
  }

  const childNotes = new Map<string | null, NoteNode[]>();
  for (const note of tree.notes) {
    const siblings = childNotes.get(note.folderId) ?? [];
    siblings.push(note);
    childNotes.set(note.folderId, siblings);
  }

  function build(parentId: string | null): TreeItem[] {
    const folders: TreeFolderItem[] = byName(childFolders.get(parentId) ?? []).map((folder) => ({
      kind: 'folder',
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      children: build(folder.id),
    }));

    const notes: TreeNoteItem[] = byName(childNotes.get(parentId) ?? []).map((note) => ({
      kind: 'note',
      id: note.id,
      name: note.name,
      folderId: note.folderId,
    }));

    return [...folders, ...notes];
  }

  return build(null);
}

/**
 * Finds every descendant folder id below a given folder.
 * @param folders All folders for the user.
 * @param rootId The folder whose subtree is walked.
 * @returns Descendant ids, not including rootId itself.
 */
export function folderDescendantIds(folders: FolderNode[], rootId: string): Set<string> {
  const children = new Map<string, string[]>();
  for (const folder of folders) {
    if (folder.parentId === null) continue;
    const siblings = children.get(folder.parentId) ?? [];
    siblings.push(folder.id);
    children.set(folder.parentId, siblings);
  }

  const descendants = new Set<string>();
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const child of children.get(current) ?? []) {
      if (!descendants.has(child)) {
        descendants.add(child);
        queue.push(child);
      }
    }
  }
  return descendants;
}

/**
 * Finds the folder a note or folder lives in, for "create next to selection".
 * @param tree Flat folders and notes.
 * @param selected The currently selected item, if any.
 * @returns The folder id to create inside, or null for the root.
 */
export function targetFolderId(
  tree: Tree,
  selected: { type: 'folder' | 'note'; id: string } | null,
): string | null {
  if (!selected) return null;
  if (selected.type === 'folder') return selected.id;
  return tree.notes.find((note) => note.id === selected.id)?.folderId ?? null;
}

/**
 * Lists a single folder's direct children (or the root's), for the "All files" table - one
 * level only, folders A-Z then notes A-Z, unlike `buildTree`'s full recursive nesting.
 * @param tree Flat folders and notes.
 * @param parentId The folder to list, or null for the root.
 * @returns The folder's direct children.
 */
export function folderChildren(tree: Tree, parentId: string | null): FolderContentItem[] {
  const folders: FolderContentItem[] = byName(
    tree.folders.filter((folder) => folder.parentId === parentId),
  ).map((folder) => ({
    kind: 'folder',
    id: folder.id,
    name: folder.name,
    updatedAt: folder.updatedAt,
  }));

  const notes: FolderContentItem[] = byName(
    tree.notes.filter((note) => note.folderId === parentId),
  ).map((note) => ({
    kind: 'note',
    id: note.id,
    name: note.name,
    updatedAt: note.updatedAt,
    size: note.size,
  }));

  return [...folders, ...notes];
}

/**
 * Walks a folder's `parentId` chain up to the root, for a breadcrumb trail.
 * @param folders All folders for the user.
 * @param folderId The current folder, or null for the root.
 * @returns The path from the root-most folder to `folderId`, root-first. Empty at the root.
 */
export function folderPath(folders: FolderNode[], folderId: string | null): FolderNode[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const path: FolderNode[] = [];

  let cursor = folderId;
  while (cursor !== null) {
    const folder = byId.get(cursor);
    if (!folder) break;
    path.unshift(folder);
    cursor = folder.parentId;
  }
  return path;
}

/**
 * The most recently updated folders and notes, newest first, for the home page's "Recently
 * used" row.
 * @param tree Flat folders and notes.
 * @param limit How many items to return.
 * @returns Up to `limit` items across both folders and notes, sorted by `updatedAt` descending.
 */
export function recentlyUsed(tree: Tree, limit: number): FolderContentItem[] {
  const items: FolderContentItem[] = [
    ...tree.folders.map((folder): FolderContentItem => ({
      kind: 'folder',
      id: folder.id,
      name: folder.name,
      updatedAt: folder.updatedAt,
    })),
    ...tree.notes.map((note): FolderContentItem => ({
      kind: 'note',
      id: note.id,
      name: note.name,
      updatedAt: note.updatedAt,
      size: note.size,
    })),
  ];

  return items.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit);
}
