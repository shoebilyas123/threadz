import { APP_NAME, GITHUB_REPO_URL } from '@brainstormer/shared';
import { components, lib } from '@/globals';
import { GitFork } from 'lucide-react';
import { Link } from 'react-router';
import { NAV_HOW_IT_WORKS, NAV_OPEN_SOURCE } from '../../constants/copy';
import { SECTION_IDS } from '../../constants/sections';
import { useLandingCta } from '../../hooks/use-landing-cta';
import { useScrolledPast } from '../../hooks/use-scrolled-past';
import { CtaLink } from '../molecules/cta-link';

const SCROLL_THRESHOLD_PX = 8;

/** Sticky top bar: brand, repository link, a jump link, theme toggle and the primary call to action. */
export function LandingNavbar() {
  const scrolled = useScrolledPast(SCROLL_THRESHOLD_PX);
  const cta = useLandingCta();

  return (
    <header
      className={lib.cn(
        'sticky top-0 z-30 border-b border-transparent transition-colors',
        scrolled && 'bg-background/80 border-border backdrop-blur',
      )}
    >
      <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <components.Logo className="size-8" />
            <span className="text-base font-semibold tracking-tight">{APP_NAME}</span>
          </Link>
          <a
            href={GITHUB_REPO_URL}
            className="border-border text-muted-foreground hover:text-foreground hidden items-center gap-1 rounded-full border px-2 py-0.5 text-xs sm:flex"
          >
            <GitFork className="size-3" />
            {NAV_OPEN_SOURCE}
          </a>
        </div>

        <a
          href={`#${SECTION_IDS.workspace}`}
          className="text-muted-foreground hover:text-foreground hidden text-sm sm:block"
        >
          {NAV_HOW_IT_WORKS}
        </a>

        <div className="flex items-center gap-2">
          <components.ThemeToggle />
          <components.Button asChild size="sm">
            <CtaLink href={cta.href} external={cta.external}>
              {cta.label}
            </CtaLink>
          </components.Button>
        </div>
      </nav>
    </header>
  );
}
