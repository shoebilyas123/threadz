import { api } from '@/globals';
import type {
  CreateAskInput,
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

export interface UsageSummary {
  plan: 'FREE' | 'PAID';
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: string;
}

export const usageKey = ['usage'] as const;

export function fetchUsage(): Promise<UsageSummary> {
  return api.apiRequest<UsageSummary>('/usage');
}
