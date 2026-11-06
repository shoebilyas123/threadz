import { type RefObject, useEffect, useState } from 'react';
import { GOOGLE_CLIENT_ID, GOOGLE_SCRIPT_SRC } from '../constants/google';
import type { GoogleAccountsId, GoogleCredentialResponse } from '../types/google';

let pendingLoad: Promise<GoogleAccountsId> | null = null;

function loadGoogleAccounts(): Promise<GoogleAccountsId> {
  const ready = window.google?.accounts.id;
  if (ready) return Promise.resolve(ready);

  pendingLoad ??= new Promise<GoogleAccountsId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.addEventListener(
      'load',
      () => {
        const accounts = window.google?.accounts.id;
        if (accounts) resolve(accounts);
        else reject(new Error('Google sign-in loaded without an accounts API'));
      },
      { once: true },
    );
    script.addEventListener('error', () => reject(new Error('Could not load Google sign-in')), {
      once: true,
    });
    document.head.append(script);
  }).catch((error: unknown) => {
    pendingLoad = null;
    throw error;
  });

  return pendingLoad;
}

/**
 * Renders Google's sign-in button into a container once its script is ready.
 * @param container Element the button is drawn into.
 * @param onCredential Called with the ID token Google returns.
 * @returns Whether a client id is configured, and whether loading the script failed.
 */
export function useGoogleButton(
  container: RefObject<HTMLDivElement | null>,
  onCredential: (credential: string) => void,
): { configured: boolean; failed: boolean } {
  const [failed, setFailed] = useState(false);
  const configured = GOOGLE_CLIENT_ID !== '';

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;

    loadGoogleAccounts()
      .then((accounts) => {
        const target = container.current;
        if (cancelled || !target) return;

        target.replaceChildren();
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
  }, [configured, container, onCredential]);

  return { configured, failed };
}
