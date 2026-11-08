import { useLayoutEffect, useRef, useState } from 'react';

export interface LeaderGeometry {
  x: number;
  y: number;
  containerWidth: number;
}

/**
 * Measures where a reviewed-text span ends — its last line's right/bottom edge, relative to
 * its container — mirroring how the real editor positions a review's leader line at the end
 * of its scanned range (`editor.view.coordsAtPos`).
 * @returns Refs for the container and the reviewed span, and the measured geometry once laid out.
 */
export function useLeaderGeometry() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sentenceRef = useRef<HTMLSpanElement>(null);
  const [geometry, setGeometry] = useState<LeaderGeometry | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const sentence = sentenceRef.current;
    if (!container || !sentence) return;

    const range = document.createRange();
    range.selectNodeContents(sentence);
    const rects = range.getClientRects();
    const lastRect = rects[rects.length - 1];
    if (!lastRect) return;

    const containerRect = container.getBoundingClientRect();
    setGeometry({
      x: lastRect.right - containerRect.left,
      y: lastRect.bottom - containerRect.top,
      containerWidth: containerRect.width,
    });
  }, []);

  return { containerRef, sentenceRef, geometry };
}
