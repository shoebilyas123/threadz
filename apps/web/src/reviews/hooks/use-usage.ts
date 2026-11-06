import { useQuery } from '@tanstack/react-query';
import { fetchUsage, usageKey } from '../api/reviews';

/**
 * Loads the signed-in user's current review-unit usage and cap for this billing cycle.
 * @returns The usage summary, loading state and any error.
 */
export function useUsage() {
  return useQuery({ queryKey: usageKey, queryFn: fetchUsage });
}
