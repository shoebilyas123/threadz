import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteReview, reviewsKey } from '../api/reviews';

/**
 * Deletes a saved review/comment, for removing one whose anchored text is gone.
 * @param noteId The note the review belongs to, for refreshing its review list.
 * @returns The delete mutation.
 */
export function useDeleteReview(noteId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reviewId: string) => deleteReview(reviewId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) }),
    onError: () => toast.error('Could not remove this comment'),
  });
}
