import { Hooks } from '@/globals';
import { CTA_PRIMARY, CTA_SIGNED_IN } from '../constants/copy';

/**
 * Picks the landing page's primary call to action based on whether a user is signed in.
 * @returns The route to link to and the button label; guests until a session is known.
 */
export function useLandingCta(): { to: string; label: string } {
  const { user } = Hooks.useSession();
  return user ? { to: '/app', label: CTA_SIGNED_IN } : { to: '/login', label: CTA_PRIMARY };
}
