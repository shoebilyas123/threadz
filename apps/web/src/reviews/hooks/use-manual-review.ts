import { api } from '@/globals';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { createLocalReview, createReview, reviewsKey, usageKey } from '../api/reviews';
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
 * Runs a Manual "Review now" or "Ask AI" call for a note, keeping the reviews list and usage
 * summary in sync. An input carrying `output` was already computed in the browser against a
 * local BYO provider and is saved as-is; otherwise the server runs the built-in or cloud BYO
 * model itself. Anchor highlighting is the caller's responsibility, since only it knows the
 * editor instance.
 * @param noteId The note the selection belongs to.
 * @returns The mutation; call mutateAsync with the review or ask input.
 */
export function useManualReview(noteId: string) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation<CreateReviewResult, Error, ManualReviewInput>({
    mutationFn: (input) => ('output' in input ? createLocalReview(input) : createReview(input)),
    onSuccess: (result, input) => {
      void queryClient.invalidateQueries({ queryKey: reviewsKey(noteId) });
      void queryClient.invalidateQueries({ queryKey: usageKey });
      if (input.kind !== 'ASK' && !result.review) toast.info('No issues found');
    },
    onError: (error) => {
      if (error instanceof api.ApiError && error.status === 402) {
        toast.error('Monthly review limit reached', {
          action: { label: 'Upgrade', onClick: () => void navigate('/settings/billing') },
        });
      } else {
        toast.error('Review failed, please try again');
      }
    },
  });
}
