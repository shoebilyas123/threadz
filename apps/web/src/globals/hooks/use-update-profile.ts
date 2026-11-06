import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type ProfileChanges, meKey, patchProfile, uploadImage } from '../api/me';
import type { CurrentUser } from '../types/user';

/**
 * Saves changes to the signed-in user's profile.
 * @returns A mutation taking the fields to change.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (changes: ProfileChanges) => patchProfile(changes),
    onSuccess: (user: CurrentUser) => {
      queryClient.setQueryData(meKey, user);
    },
  });
}

/**
 * Uploads an image and returns its id and URL.
 * @returns A mutation taking the chosen file.
 */
export function useUploadImage(purpose: 'note' | 'avatar') {
  return useMutation({
    mutationFn: (file: File) => uploadImage(file, purpose),
  });
}
