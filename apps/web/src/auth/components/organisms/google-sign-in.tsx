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

  const { configured, failed } = useGoogleButton(container, onCredential);

  if (!configured) return null;

  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <div
          className="bg-foreground/5 ring-foreground/10 w-fit overflow-hidden rounded-full ring-1 [&_iframe]:bg-transparent [&>div]:bg-transparent"
          ref={container}
        />
      </div>

      {failed ? (
        <p className="text-muted-foreground text-center text-xs">
          Google sign-in could not load. Use your email below.
        </p>
      ) : null}

      <FormError
        message={signIn.error ? errorMessage(signIn.error, 'Google sign-in failed') : null}
      />

      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs tracking-wide uppercase">or</span>
        <span className="bg-border h-px flex-1" />
      </div>
    </div>
  );
}
