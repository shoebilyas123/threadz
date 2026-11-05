import { useSyncExternalStore } from 'react';
import { TIER_MIN_WIDTH } from '../constants/breakpoints';
import type { LayoutTier } from '../types/layout';

function readTier(): LayoutTier {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width >= TIER_MIN_WIDTH.desktop) return 'desktop';
  if (width >= TIER_MIN_WIDTH.tablet) return 'tablet';
  return 'phone';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/**
 * Tracks which layout tier the viewport is in.
 * @returns 'phone', 'tablet' or 'desktop', updated on resize.
 */
export function useLayoutTier(): LayoutTier {
  return useSyncExternalStore(subscribe, readTier, () => 'desktop');
}
