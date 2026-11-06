import { useQuery } from '@tanstack/react-query';
import { fetchNote, noteKey } from '../api/notes';

/**
 * Loads a single note's full content.
 * @param id The note to load.
 * @returns The note, loading state and any error.
 */
export function useNote(id: string) {
  return useQuery({ queryKey: noteKey(id), queryFn: () => fetchNote(id) });
}
