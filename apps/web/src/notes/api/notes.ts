import { api } from '@/globals';
import type { NoteDetail, NoteSummary } from '../types/note';

export function noteKey(id: string) {
  return ['note', id] as const;
}

export function fetchNote(id: string): Promise<NoteDetail> {
  return api.apiRequest<NoteDetail>(`/notes/${id}`);
}

export interface NoteChanges {
  version?: number;
  name?: string;
  content?: string;
}

export function updateNote(id: string, changes: NoteChanges): Promise<NoteSummary> {
  return api.apiJson<NoteSummary>(`/notes/${id}`, 'PATCH', changes);
}
