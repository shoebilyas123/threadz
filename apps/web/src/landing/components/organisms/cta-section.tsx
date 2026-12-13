import { GITHUB_ISSUES_URL } from '@brainstormer/shared';
import { components } from '@/globals';
import { CTA_BODY, CTA_HEADLINE, CTA_ISSUE, HERO_NOTE } from '../../constants/copy';
import { useLandingCta } from '../../hooks/use-landing-cta';
import { CtaLink } from '../molecules/cta-link';

/** The closing section: the primary call to action with a secondary link to GitHub issues. */
export function CtaSection() {
  const cta = useLandingCta();

  return (
    <section className="border-border flex flex-col items-center gap-6 border-t px-4 py-16 text-center sm:py-24">
      <h2 className="max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">{CTA_HEADLINE}</h2>
      <p className="text-muted-foreground max-w-md text-base">{CTA_BODY}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <components.Button asChild size="lg">
          <CtaLink href={cta.href} external={cta.external}>
            {cta.label}
          </CtaLink>
        </components.Button>
        <components.Button asChild size="lg" variant="ghost">
          <a href={GITHUB_ISSUES_URL}>{CTA_ISSUE}</a>
        </components.Button>
      </div>
      <p className="text-muted-foreground text-xs">{HERO_NOTE}</p>
    </section>
  );
}
