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
  folderId: string;
}

export type TreeItem = TreeFolderItem | TreeNoteItem;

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

  const childNotes = new Map<string, NoteNode[]>();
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

    const notes: TreeNoteItem[] =
      parentId === null
        ? []
        : byName(childNotes.get(parentId) ?? []).map((note) => ({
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
