import { APP_NAME } from '@brainstormer/shared';
import { components } from '@/globals';
import { motion, useReducedMotion } from 'motion/react';
import { CTA_SECONDARY, HERO_HEADLINE, HERO_NOTE, HERO_SUBHEAD } from '../../constants/copy';
import { SECTION_IDS } from '../../constants/sections';
import { useLandingCta } from '../../hooks/use-landing-cta';
import { CtaLink } from '../molecules/cta-link';
import { MockFrame } from './mock-frame';
import { MockReview } from './mock-review';

const riseIn = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

export function Hero() {
  const reduceMotion = useReducedMotion();
  const cta = useLandingCta();

  return (
    <section className="relative flex flex-col items-center overflow-hidden px-4 pt-24 pb-16 text-center sm:pt-32 sm:pb-20">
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
        <motion.div
          variants={riseIn}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-3"
        >
          <div className="flex flex-wrap items-center justify-center gap-3">
            <components.Button asChild size="lg">
              <CtaLink href={cta.href} external={cta.external}>
                {cta.label}
              </CtaLink>
            </components.Button>
            <components.Button asChild size="lg" variant="outline">
              <a href={`#${SECTION_IDS.workspace}`}>{CTA_SECONDARY}</a>
            </components.Button>
          </div>
          <p className="text-muted-foreground text-xs">{HERO_NOTE}</p>
        </motion.div>
      </motion.div>

      <div className="mt-14 w-full max-w-5xl">
        <MockFrame modeLabel="Auto" wordCount={154}>
          <MockReview />
        </MockFrame>
      </div>
    </section>
  );
}
