import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsKey, updateReviewAnchor } from '../api/reviews';

/**
 * Persists a review's current anchor, for keeping a comment's saved position in step with
 * edits to its scanned block so a later reload doesn't seed a stale, out-of-range anchor.
 * @param noteId The note the review belongs to, for refreshing its review list.
 * @returns The update mutation.
 */
export function useUpdateReviewAnchor(noteId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (vars: { reviewId: string; anchorFrom: number; anchorTo: number }) =>
      updateReviewAnchor(vars.reviewId, vars.anchorFrom, vars.anchorTo),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) }),
  });
}
