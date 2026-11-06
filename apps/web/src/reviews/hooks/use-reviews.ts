import { useQuery } from '@tanstack/react-query';
import { fetchReviews, reviewsKey } from '../api/reviews';

/**
 * Loads a note's saved reviews/comments, for restoring them when the note is reopened.
 * @param noteId The note to load reviews for.
 * @returns The reviews, loading state and any error.
 */
export function useReviews(noteId: string) {
  return useQuery({ queryKey: reviewsKey(noteId), queryFn: () => fetchReviews(noteId) });
}
