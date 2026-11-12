import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

interface FeatureSectionProps {
  id?: string;
  heading: string;
  body: string;
  children: ReactNode;
}

const MOCKUP_HIDDEN = { opacity: 0, y: 24, scale: 0.97, rotateX: 3 };
const MOCKUP_SHOWN = { opacity: 1, y: 0, scale: 1, rotateX: 0 };
const CAPTION_HIDDEN = { opacity: 0, y: 16 };
const CAPTION_SHOWN = { opacity: 1, y: 0 };

/** A section pairing a caption with a mockup, revealed once as it scrolls into view. */
export function FeatureSection({ id, heading, body, children }: FeatureSectionProps) {
  const reduceMotion = useReducedMotion();
  const viewport = { once: true, amount: 0.25 } as const;

  return (
    <section
      id={id}
      className="flex scroll-mt-20 flex-col items-center justify-center gap-8 px-4 py-16 sm:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : CAPTION_HIDDEN}
        whileInView={CAPTION_SHOWN}
        viewport={viewport}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        className="max-w-lg text-center"
      >
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h2>
        <p className="text-muted-foreground mt-3 text-base">{body}</p>
      </motion.div>
      <div style={{ perspective: 1200 }} className="w-full max-w-5xl">
        <motion.div
          initial={reduceMotion ? false : MOCKUP_HIDDEN}
          whileInView={MOCKUP_SHOWN}
          viewport={viewport}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
