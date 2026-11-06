import { Hooks, api } from '@/globals';
import type { ReviewSettings } from '@brainstormer/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Reads the signed-in user's global review settings (mode, interval, review types) and lets
 * them be updated. Settings live on the user, not the note, so every open note shares them.
 * @returns The current settings (null while the session is loading) and a save mutation.
 */
export function useReviewSettings() {
  const { user } = Hooks.useSession();
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: (settings: ReviewSettings) => api.patchReviewSettings(settings),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(api.meKey, updatedUser);
    },
  });

  return { settings: user?.reviewSettings ?? null, update };
}
