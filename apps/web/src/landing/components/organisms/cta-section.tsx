import { components } from '@/globals';
import { Link } from 'react-router';
import { CTA_BODY, CTA_CONTACT, CTA_HEADLINE, HERO_NOTE } from '../../constants/copy';
import { useLandingCta } from '../../hooks/use-landing-cta';

/** The closing section: a sign-up call to action with a secondary link to the contact page. */
export function CtaSection() {
  const cta = useLandingCta();

  return (
    <section className="border-border flex flex-col items-center gap-6 border-t px-4 py-16 text-center sm:py-24">
      <h2 className="max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">{CTA_HEADLINE}</h2>
      <p className="text-muted-foreground max-w-md text-base">{CTA_BODY}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <components.Button asChild size="lg">
          <Link to={cta.to}>{cta.label}</Link>
        </components.Button>
        <components.Button asChild size="lg" variant="ghost">
          <Link to="/contact">{CTA_CONTACT}</Link>
        </components.Button>
      </div>
      <p className="text-muted-foreground text-xs">{HERO_NOTE}</p>
    </section>
  );
}
