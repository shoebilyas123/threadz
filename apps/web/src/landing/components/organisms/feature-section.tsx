import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

interface FeatureSectionProps {
  heading: string;
  body: string;
  children: ReactNode;
}

const MOCKUP_HIDDEN = { opacity: 0, y: 48, scale: 0.92, rotateX: 6 };
const MOCKUP_SHOWN = { opacity: 1, y: 0, scale: 1, rotateX: 0 };
const CAPTION_HIDDEN = { opacity: 0, y: 16 };
const CAPTION_SHOWN = { opacity: 1, y: 0 };

/** A full-viewport section pairing a caption with a mockup, revealed once as it scrolls into view. */
export function FeatureSection({ heading, body, children }: FeatureSectionProps) {
  const reduceMotion = useReducedMotion();
  const viewport = { once: true, amount: 0.4 } as const;

  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-20">
      <motion.div
        initial={reduceMotion ? false : CAPTION_HIDDEN}
        whileInView={CAPTION_SHOWN}
        viewport={viewport}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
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
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
