import { APP_NAME } from '@brainstormer/shared';
import { components } from '@/globals';
import { motion, useReducedMotion } from 'motion/react';
import { HERO_HEADLINE, HERO_SCROLL_HINT, HERO_SUBHEAD } from '../../constants/copy';

const riseIn = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

export function Hero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(40% 35% at 30% 25%, color-mix(in srgb, var(--primary) 14%, transparent), transparent), ' +
            'radial-gradient(35% 30% at 72% 68%, color-mix(in srgb, var(--primary) 10%, transparent), transparent)',
        }}
      />
      <motion.div
        initial={reduceMotion ? 'shown' : 'hidden'}
        animate="shown"
        transition={{ staggerChildren: 0.08 }}
        className="flex max-w-2xl flex-col items-center gap-6"
      >
        <motion.p
          variants={riseIn}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-muted-foreground flex items-center gap-2 text-sm font-medium tracking-wide uppercase"
        >
          <components.Logo className="size-9" />
          {APP_NAME}
        </motion.p>
        <motion.h1
          variants={riseIn}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-4xl font-semibold tracking-tight sm:text-6xl"
        >
          {HERO_HEADLINE}
        </motion.h1>
        <motion.p
          variants={riseIn}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-muted-foreground max-w-lg text-base sm:text-lg"
        >
          {HERO_SUBHEAD}
        </motion.p>
        <motion.p
          variants={riseIn}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-muted-foreground mt-8 text-xs font-medium tracking-wide uppercase"
        >
          {HERO_SCROLL_HINT}
        </motion.p>
      </motion.div>
    </section>
  );
}
