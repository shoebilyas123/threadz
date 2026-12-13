import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createLocalReview, createReview, reviewsKey } from '../api/reviews';
import { REVIEW_ERROR_TOAST_ID } from '../constants/review-error';
import { describeReviewError } from '../lib/review-error-message';
import type {
  CreateAskInput,
  CreateLocalAskInput,
  CreateLocalReviewInput,
  CreateReviewInput,
  CreateReviewResult,
} from '../types/review';

type ManualReviewInput =
  | CreateReviewInput
  | CreateAskInput
  | CreateLocalReviewInput
  | CreateLocalAskInput;

/**
 * Runs a Manual "Review now" or "Ask AI" call for a note, keeping the reviews list in
 * sync. An input carrying `output` was already computed in the browser against a
 * local BYO provider and is saved as-is; otherwise the server runs the built-in or cloud BYO
 * model itself. Anchor highlighting is the caller's responsibility, since only it knows the
 * editor instance.
 * @param noteId The note the selection belongs to.
 * @returns The mutation; call mutateAsync with the review or ask input.
 */
export function useManualReview(noteId: string) {
  const queryClient = useQueryClient();

  return useMutation<CreateReviewResult, Error, ManualReviewInput>({
    mutationFn: (input) => ('output' in input ? createLocalReview(input) : createReview(input)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) });
    },
    onError: (error) => {
      const { message } = describeReviewError(error, 'Review failed, please try again');
      toast.error(message, { id: REVIEW_ERROR_TOAST_ID });
    },
  });
}
