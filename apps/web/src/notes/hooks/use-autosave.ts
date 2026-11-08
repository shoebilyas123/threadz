import { api } from '@/globals';
import { api as reviewsApi } from '@/reviews';
import { AUTOSAVE_DEBOUNCE_MS } from '@brainstormer/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { updateNote } from '../api/notes';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'conflict' | 'error';

interface UseAutosaveOptions {
  noteId: string;
  initialVersion: number;
  initialContent: string;
}

export interface UseAutosaveResult {
  status: SaveStatus;
  version: number;
  /** Debounces a save of the given content; call on every editor change. */
  scheduleSave: (content: string) => void;
  /**
   * Renames the note immediately. Renaming never requires a version (the API only checks it
   * for content writes), but the new version it returns still has to move the baseline forward
   * so the next content save isn't rejected as stale.
   */
  renameNote: (name: string) => Promise<void>;
  /** Replaces local state with a freshly fetched note, clearing any conflict. */
  applyServerSnapshot: (version: number, content: string) => void;
}

/**
 * Debounces saving a note's content and enforces the optimistic version check.
 * @param options The note id and its freshly loaded version/content.
 * @returns Save status, the known-good version, and functions to drive saving.
 */
export function useAutosave({
  noteId,
  initialVersion,
  initialContent,
}: UseAutosaveOptions): UseAutosaveResult {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [version, setVersionState] = useState(initialVersion);

  const versionRef = useRef(initialVersion);
  const savedContent = useRef(initialContent);
  const latestContent = useRef(initialContent);
  const isSaving = useRef(false);
  const isConflicted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    versionRef.current = initialVersion;
    savedContent.current = initialContent;
    latestContent.current = initialContent;
    isConflicted.current = false;
    setVersionState(initialVersion);
    setStatus('idle');
    // Only re-seed when switching to a different note or reloading after a conflict.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId, initialVersion]);

  const flush = useCallback((): void => {
    if (isSaving.current || isConflicted.current) return;
    const content = latestContent.current;
    if (content === savedContent.current) return;

    isSaving.current = true;
    setStatus('saving');

    updateNote(noteId, { version: versionRef.current, content })
      .then((result) => {
        savedContent.current = content;
        versionRef.current = result.version;
        setVersionState(result.version);
        setStatus('saved');
        isSaving.current = false;
        // A saved edit may have deleted text a review was scanning - the server prunes any
        // review whose text is now gone as part of this same save, so refresh the list to
        // pick that up rather than waiting for some unrelated refetch.
        void queryClient.invalidateQueries({ queryKey: reviewsApi.reviewsKey(noteId) });
        // Only chain into another save when newer content arrived while this one was in
        // flight. A failed attempt never auto-retries - the next edit's scheduleSave does.
        if (latestContent.current !== savedContent.current) flush();
      })
      .catch((error: unknown) => {
        isSaving.current = false;
        if (error instanceof api.ApiError && error.status === 409) {
          isConflicted.current = true;
          setStatus('conflict');
        } else {
          setStatus('error');
        }
      });
  }, [noteId, queryClient]);

  const scheduleSave = useCallback(
    (content: string) => {
      latestContent.current = content;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, AUTOSAVE_DEBOUNCE_MS);
    },
    [flush],
  );

  useEffect(() => {
    return () => {
      clearTimeout(timer.current);
      flush();
    };
  }, [flush]);

  const applyServerSnapshot = useCallback((freshVersion: number, freshContent: string) => {
    isConflicted.current = false;
    versionRef.current = freshVersion;
    savedContent.current = freshContent;
    latestContent.current = freshContent;
    setVersionState(freshVersion);
    setStatus('idle');
  }, []);

  const renameNote = useCallback(
    async (name: string): Promise<void> => {
      const result = await updateNote(noteId, { name });
      versionRef.current = result.version;
      setVersionState(result.version);
    },
    [noteId],
  );

  return { status, version, scheduleSave, renameNote, applyServerSnapshot };
}
