import { api } from '@/globals';
import { REVIEW_ERROR_CODES } from '@brainstormer/shared';
import type { ReviewErrorInfo } from '../types/review-error';

/**
 * Maps a failed review or ask call to the toast copy to show.
 * @param error The error thrown by the review request.
 * @param fallback The copy to use when the failure is not one of the known LLM outages.
 * @returns The message, and whether the failure is permanent until the server is configured.
 */
export function describeReviewError(error: unknown, fallback: string): ReviewErrorInfo {
  if (error instanceof api.ApiError && error.code === REVIEW_ERROR_CODES.NOT_CONFIGURED) {
    return { message: "AI review isn't set up on this server yet", permanent: true };
  }
  if (error instanceof api.ApiError && error.code === REVIEW_ERROR_CODES.UNAVAILABLE) {
    return {
      message: 'AI review is temporarily unavailable, try again shortly',
      permanent: false,
    };
  }
  if (error instanceof TypeError) {
    return { message: "Can't reach the server, check your connection", permanent: false };
  }
  return { message: fallback, permanent: false };
}
