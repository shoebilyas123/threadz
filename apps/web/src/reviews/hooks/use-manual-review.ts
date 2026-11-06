import { api } from '@/globals';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createReview, reviewsKey, usageKey } from '../api/reviews';
import type { CreateAskInput, CreateReviewInput, CreateReviewResult } from '../types/review';

/**
 * Runs a Manual "Review now" or "Ask AI" call for a note, keeping the reviews list and usage
 * summary in sync. Anchor highlighting is the caller's responsibility, since only it knows the
 * editor instance.
 * @param noteId The note the selection belongs to.
 * @returns The mutation; call mutateAsync with the review or ask input.
 */
export function useManualReview(noteId: string) {
  const queryClient = useQueryClient();

  return useMutation<CreateReviewResult, Error, CreateReviewInput | CreateAskInput>({
    mutationFn: (input) => createReview(input),
    onSuccess: (result, input) => {
      void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) });
      void queryClient.invalidateQueries({ queryKey: usageKey });
      if (input.kind !== 'ASK' && !result.review) toast.info('No issues found');
    },
    onError: (error) => {
      toast.error(
        error instanceof api.ApiError && error.status === 402
          ? 'Monthly review limit reached'
          : 'Review failed, please try again',
      );
    },
  });
}
