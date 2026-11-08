import { useInView } from 'motion/react';
import { useRef } from 'react';

/**
 * Tracks whether an element has scrolled into view, once. Used to trigger a mockup's cursor
 * performance exactly once as its section arrives, rather than replaying on every scroll pass.
 * @param amount Fraction of the element that must be visible before it counts as "in view".
 * @returns A ref to attach to the tracked element, and whether it has entered view yet.
 */
export function usePlayInView(amount = 0.4) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount });
  return { ref, isInView };
}
