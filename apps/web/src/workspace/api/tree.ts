import { api } from '@/globals';
import type { FolderNode, NoteNode, Tree } from '../types/tree';

export const treeKey = ['tree'] as const;

export function fetchTree(): Promise<Tree> {
  return api.apiRequest<Tree>('/tree');
}

export function createFolder(name: string, parentId: string | null): Promise<FolderNode> {
  return api.apiJson<FolderNode>('/folders', 'POST', { name, parentId });
}

export function updateFolder(
  id: string,
  changes: { name?: string; parentId?: string | null },
): Promise<FolderNode> {
  return api.apiJson<FolderNode>(`/folders/${id}`, 'PATCH', changes);
}

export function deleteFolder(id: string): Promise<void> {
  return api.apiRequest<void>(`/folders/${id}`, { method: 'DELETE' });
}

export function createNote(name: string, folderId: string | null): Promise<NoteNode> {
  return api.apiJson<NoteNode>('/notes', 'POST', { name, folderId });
}

export function updateNote(
  id: string,
  changes: { name?: string; folderId?: string | null },
): Promise<NoteNode> {
  return api.apiJson<NoteNode>(`/notes/${id}`, 'PATCH', changes);
}

export function deleteNote(id: string): Promise<void> {
  return api.apiRequest<void>(`/notes/${id}`, { method: 'DELETE' });
}
