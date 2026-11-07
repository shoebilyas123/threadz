export interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  updatedAt: string;
}

export interface NoteNode {
  id: string;
  name: string;
  folderId: string | null;
  updatedAt: string;
  size: number;
}

export interface Tree {
  folders: FolderNode[];
  notes: NoteNode[];
}

export type SelectedItem = { type: 'folder'; id: string } | { type: 'note'; id: string } | null;
