import { components } from '@/globals';
import { type FormEvent, useState } from 'react';
import { useRequestOtp } from '../../hooks/use-sign-in';
import { errorMessage } from '../../lib/error-message';
import { FormError } from '../molecules/form-error';

export function EmailForm() {
  const [email, setEmail] = useState('');
  const requestOtp = useRequestOtp();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) requestOtp.mutate(email.trim());
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div className="space-y-2">
        <components.Label htmlFor="email">Email</components.Label>
        <components.Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>

      <FormError
        message={requestOtp.error ? errorMessage(requestOtp.error, 'Could not send a code') : null}
      />

      <components.Button type="submit" className="w-full" disabled={requestOtp.isPending}>
        {requestOtp.isPending ? 'Sending…' : 'Email me a code'}
      </components.Button>
    </form>
  );
}
