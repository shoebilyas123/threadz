import { APP_NAME, GITHUB_ISSUES_URL, GITHUB_REPO_URL } from '@brainstormer/shared';
import { components, constants } from '@/globals';
import { Link } from 'react-router';
import {
  CTA_ISSUE,
  FOOTER_CONTACT,
  FOOTER_GITHUB,
  FOOTER_LICENSE,
  FOOTER_PRODUCT,
  FOOTER_SUPPORT,
  FOOTER_TAGLINE,
  NAV_HOW_IT_WORKS,
  NAV_OPEN_SOURCE,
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
              <a href={`#${SECTION_IDS.openSource}`} className={LINK_CLASS}>
                {NAV_OPEN_SOURCE}
              </a>
            </li>
            <li>
              <a href={GITHUB_REPO_URL} className={LINK_CLASS}>
                {FOOTER_GITHUB}
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium">{FOOTER_SUPPORT}</h3>
          <ul className="space-y-2">
            <li>
              <a href={GITHUB_ISSUES_URL} className={LINK_CLASS}>
                {CTA_ISSUE}
              </a>
            </li>
            {constants.LANDING_ONLY ? null : (
              <li>
                <Link to="/contact" className={LINK_CLASS}>
                  {FOOTER_CONTACT}
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        © {CURRENT_YEAR} {APP_NAME} · {FOOTER_LICENSE}
      </p>
    </footer>
  );
}
