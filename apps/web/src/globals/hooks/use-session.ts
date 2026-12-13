import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../api/http';
import { fetchMe, meKey } from '../api/me';
import { LANDING_ONLY } from '../constants/app';
import type { CurrentUser } from '../types/user';

export interface Session {
  user: CurrentUser | null;
  isLoading: boolean;
}

/**
 * Reads the signed-in user, treating a 401 as "signed out" rather than an error.
 * @returns The current user, or null once it is known there is none.
 */
export function useSession(): Session {
  const query = useQuery<CurrentUser | null>({
    queryKey: meKey,
    retry: false,
    staleTime: 60_000,
    queryFn: async () => {
      if (LANDING_ONLY) return null;
      try {
        return await fetchMe();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });

  return { user: query.data ?? null, isLoading: query.isPending };
}
