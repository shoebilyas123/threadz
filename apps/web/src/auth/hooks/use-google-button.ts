import { type RefObject, useEffect, useState } from 'react';
import { GOOGLE_CLIENT_ID, GOOGLE_SCRIPT_SRC } from '../constants/google';
import type { GoogleCredentialResponse } from '../types/google';

function loadGoogleScript(): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT_SRC}"]`);
  if (existing) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('Could not load Google sign-in')), {
      once: true,
    });
    document.head.append(script);
  });
}

/**
 * Renders Google's sign-in button into a container once its script is ready.
 * @param container Element the button is drawn into.
 * @param onCredential Called with the ID token Google returns.
 * @returns Whether Google sign-in is available at all.
 */
export function useGoogleButton(
  container: RefObject<HTMLDivElement | null>,
  onCredential: (credential: string) => void,
): { enabled: boolean } {
  const [failed, setFailed] = useState(false);
  const enabled = GOOGLE_CLIENT_ID !== '' && !failed;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const target = container.current;
        const accounts = window.google?.accounts.id;
        if (cancelled || !target || !accounts) return;

        accounts.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: GoogleCredentialResponse) => onCredential(response.credential),
          cancel_on_tap_outside: true,
        });
        accounts.renderButton(target, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 320,
          logo_alignment: 'center',
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, container, onCredential]);

  return { enabled };
}
