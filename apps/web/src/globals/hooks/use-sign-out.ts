import { useMutation, useQueryClient } from '@tanstack/react-query';
import { signOut } from '../api/me';

/**
 * Ends the session and clears every cached query.
 * @returns A mutation whose mutate() signs the user out.
 */
export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: signOut,
    onSettled: () => {
      queryClient.clear();
    },
  });
}
