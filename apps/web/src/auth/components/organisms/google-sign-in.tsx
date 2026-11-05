import { useCallback, useRef } from 'react';
import { useGoogleButton } from '../../hooks/use-google-button';
import { useGoogleSignIn } from '../../hooks/use-sign-in';
import { errorMessage } from '../../lib/error-message';
import { FormError } from '../molecules/form-error';

export function GoogleSignIn() {
  const container = useRef<HTMLDivElement>(null);
  const signIn = useGoogleSignIn();
  const { mutate } = signIn;

  const onCredential = useCallback(
    (credential: string) => {
      mutate(credential);
    },
    [mutate],
  );

  const { enabled } = useGoogleButton(container, onCredential);

  if (!enabled) return null;

  return (
    <div className="space-y-3">
      <div className="flex justify-center" ref={container} />
      <FormError
        message={signIn.error ? errorMessage(signIn.error, 'Google sign-in failed') : null}
      />
      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs uppercase tracking-wide">or</span>
        <span className="bg-border h-px flex-1" />
      </div>
    </div>
  );
}
