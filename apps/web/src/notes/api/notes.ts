import { api } from '@/globals';
import type { NoteDetail } from '../types/note';

export function noteKey(id: string) {
  return ['note', id] as const;
}

export function fetchNote(id: string): Promise<NoteDetail> {
  return api.apiRequest<NoteDetail>(`/notes/${id}`);
}
