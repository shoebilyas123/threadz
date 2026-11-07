import { api } from '@/globals';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createFolder,
  createNote,
  deleteFolder,
  deleteNote,
  treeKey,
  updateFolder,
  updateNote,
} from '../api/tree';

function describeError(error: unknown, fallback: string): string {
  return error instanceof api.ApiError ? error.message : fallback;
}

/**
 * Wraps the folder/note write endpoints with a shared tree refetch and error toast.
 * @returns Mutations for creating, renaming/moving and deleting folders and notes.
 */
export function useTreeMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: treeKey });

  const createFolderMutation = useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId: string | null }) =>
      createFolder(name, parentId),
    onSuccess: invalidate,
    onError: (error) => toast.error(describeError(error, 'Could not create the folder')),
  });

  const createNoteMutation = useMutation({
    mutationFn: ({ name, folderId }: { name: string; folderId: string | null }) =>
      createNote(name, folderId),
    onSuccess: invalidate,
    onError: (error) => toast.error(describeError(error, 'Could not create the note')),
  });

  const updateFolderMutation = useMutation({
    mutationFn: ({
      id,
      changes,
    }: {
      id: string;
      changes: { name?: string; parentId?: string | null };
    }) => updateFolder(id, changes),
    onSuccess: invalidate,
    onError: (error) => {
      toast.error(describeError(error, 'Could not update the folder'));
      invalidate();
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({
      id,
      changes,
    }: {
      id: string;
      changes: { name?: string; folderId?: string | null };
    }) => updateNote(id, changes),
    onSuccess: invalidate,
    onError: (error) => {
      toast.error(describeError(error, 'Could not update the note'));
      invalidate();
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: (id: string) => deleteFolder(id),
    onSuccess: invalidate,
    onError: (error) => toast.error(describeError(error, 'Could not delete the folder')),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id: string) => deleteNote(id),
    onSuccess: invalidate,
    onError: (error) => toast.error(describeError(error, 'Could not delete the note')),
  });

  return {
    createFolder: createFolderMutation,
    createNote: createNoteMutation,
    updateFolder: updateFolderMutation,
    updateNote: updateNoteMutation,
    deleteFolder: deleteFolderMutation,
    deleteNote: deleteNoteMutation,
  };
}
