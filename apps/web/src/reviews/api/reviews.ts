import { api } from '@/globals';
import type {
  CreateAskInput,
  CreateLocalAskInput,
  CreateLocalReviewInput,
  CreateReviewInput,
  CreateReviewResult,
  ReviewRecord,
} from '../types/review';

export function reviewsKey(noteId: string) {
  return ['reviews', noteId] as const;
}

export function fetchReviews(noteId: string): Promise<ReviewRecord[]> {
  return api.apiRequest<ReviewRecord[]>(`/notes/${noteId}/reviews`);
}

export function createReview(
  input: CreateReviewInput | CreateAskInput,
): Promise<CreateReviewResult> {
  return api.apiJson<CreateReviewResult>('/reviews', 'POST', input);
}

/** Saves a review the browser already ran against a local BYO provider. */
export function createLocalReview(
  input: CreateLocalReviewInput | CreateLocalAskInput,
): Promise<CreateReviewResult> {
  return api.apiJson<CreateReviewResult>('/reviews/local', 'POST', input);
}

export function deleteReview(reviewId: string): Promise<void> {
  return api.apiRequest<void>(`/reviews/${reviewId}`, { method: 'DELETE' });
}

/** Persists a review's current anchor, for keeping it in step with edits to its scanned block. */
export function updateReviewAnchor(
  reviewId: string,
  anchorFrom: number,
  anchorTo: number,
): Promise<void> {
  return api.apiJson<void>(`/reviews/${reviewId}`, 'PATCH', { anchorFrom, anchorTo });
}

export interface UsageSummary {
  plan: 'FREE' | 'PAID';
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: string;
  cancelAtPeriodEnd: boolean;
}

export const usageKey = ['usage'] as const;

export function fetchUsage(): Promise<UsageSummary> {
  return api.apiRequest<UsageSummary>('/usage');
}
