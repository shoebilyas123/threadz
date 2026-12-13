import { GITHUB_REPO_URL } from '@brainstormer/shared';
import { Hooks, constants } from '@/globals';
import { CTA_GITHUB, CTA_PRIMARY, CTA_SIGNED_IN } from '../constants/copy';

/**
 * Picks the landing page's primary call to action: the repository on landing-only builds,
 * otherwise the app or sign-in depending on whether a user is signed in.
 * @returns The link target, the button label and whether the target leaves the site.
 */
export function useLandingCta(): { href: string; label: string; external: boolean } {
  const { user } = Hooks.useSession();
  if (constants.LANDING_ONLY) return { href: GITHUB_REPO_URL, label: CTA_GITHUB, external: true };
  return user
    ? { href: '/app', label: CTA_SIGNED_IN, external: false }
    : { href: '/login', label: CTA_PRIMARY, external: false };
}
