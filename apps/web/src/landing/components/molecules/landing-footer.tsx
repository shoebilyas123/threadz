import { APP_NAME } from '@brainstormer/shared';
import { components } from '@/globals';
import { Link } from 'react-router';
import {
  CTA_CONTACT,
  FOOTER_PRODUCT,
  FOOTER_SIGN_IN,
  FOOTER_SUPPORT,
  FOOTER_TAGLINE,
  NAV_HOW_IT_WORKS,
} from '../../constants/copy';
import { SECTION_IDS } from '../../constants/sections';

const LINK_CLASS = 'text-muted-foreground hover:text-foreground text-sm';
const CURRENT_YEAR = new Date().getFullYear();

/** Site footer: brand blurb, product and support links, and copyright. */
export function LandingFooter() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-10">
      <components.Separator />
      <div className="grid gap-8 py-10 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <components.Logo className="size-8" />
            <span className="text-base font-semibold tracking-tight">{APP_NAME}</span>
            <components.BetaRibbon />
          </div>
          <p className="text-muted-foreground max-w-xs text-sm">{FOOTER_TAGLINE}</p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium">{FOOTER_PRODUCT}</h3>
          <ul className="space-y-2">
            <li>
              <a href={`#${SECTION_IDS.workspace}`} className={LINK_CLASS}>
                {NAV_HOW_IT_WORKS}
              </a>
            </li>
            <li>
              <Link to="/login" className={LINK_CLASS}>
                {FOOTER_SIGN_IN}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium">{FOOTER_SUPPORT}</h3>
          <ul className="space-y-2">
            <li>
              <Link to="/contact" className={LINK_CLASS}>
                {CTA_CONTACT}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        © {CURRENT_YEAR} {APP_NAME}
      </p>
    </footer>
  );
}
