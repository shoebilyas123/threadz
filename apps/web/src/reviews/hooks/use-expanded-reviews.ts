import { useEffect, useRef, useState } from 'react';
import type { ReviewRecord } from '../types/review';

export interface ExpandedReviews {
  isExpanded: (reviewId: string) => boolean;
  toggle: (reviewId: string) => void;
}

/**
 * Decides which comment card is open: the most recently received review stays expanded by
 * default, every other one stays collapsed, and either can be flipped by the user. The moment a
 * new review arrives, that override is dropped so the new review becomes the open one again.
 * @param reviews The note's reviews, oldest first (as the API returns them).
 * @returns Whether a given review is expanded, and a function to toggle it.
 */
export function useExpandedReviews(reviews: ReviewRecord[]): ExpandedReviews {
  const latestId = reviews.at(-1)?.id ?? null;
  const [manuallyToggled, setManuallyToggled] = useState<Set<string>>(new Set());
  const previousLatestId = useRef(latestId);

  useEffect(() => {
    if (latestId !== previousLatestId.current) {
      setManuallyToggled(new Set());
      previousLatestId.current = latestId;
    }
  }, [latestId]);

  return {
    isExpanded: (reviewId) => {
      const toggled = manuallyToggled.has(reviewId);
      return reviewId === latestId ? !toggled : toggled;
    },
    toggle: (reviewId) => {
      setManuallyToggled((previous) => {
        const next = new Set(previous);
        if (next.has(reviewId)) next.delete(reviewId);
        else next.add(reviewId);
        return next;
      });
    },
  };
}
