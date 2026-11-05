import { components } from '@/globals';
import { type FormEvent, useState } from 'react';
import { OTP_DIGITS } from '../../constants/otp';
import { useRequestOtp, useVerifyOtp } from '../../hooks/use-sign-in';
import { errorMessage } from '../../lib/error-message';
import { FormError } from '../molecules/form-error';

export function CodeForm({ email }: { email: string }) {
  const [code, setCode] = useState('');
  const verify = useVerifyOtp();
  const resend = useRequestOtp();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === OTP_DIGITS) verify.mutate({ email, code });
  };

  const failure = verify.error ?? resend.error;

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div className="space-y-2">
        <components.Label htmlFor="code">{OTP_DIGITS}-digit code</components.Label>
        <components.Input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={OTP_DIGITS}
          placeholder="000000"
          className="text-center font-mono text-xl tracking-[0.5em]"
          value={code}
          onChange={(event) => setCode(event.target.value.replaceAll(/\D/g, ''))}
        />
      </div>

      <FormError message={failure ? errorMessage(failure, 'That did not work') : null} />

      <components.Button
        type="submit"
        className="w-full"
        disabled={code.length !== OTP_DIGITS || verify.isPending}
      >
        {verify.isPending ? 'Checking…' : 'Sign in'}
      </components.Button>

      <components.Button
        type="button"
        variant="ghost"
        className="w-full"
        disabled={resend.isPending}
        onClick={() => resend.mutate(email)}
      >
        {resend.isPending ? 'Sending…' : 'Send a new code'}
      </components.Button>
    </form>
  );
}
