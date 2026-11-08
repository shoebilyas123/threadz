import { components as authComponents } from '@/auth';
import { components } from '@/globals';
import { motion, useReducedMotion } from 'motion/react';
import { type FormEvent, useState } from 'react';
import {
  COMING_SOON_BODY,
  COMING_SOON_ERROR_FALLBACK,
  COMING_SOON_HEADLINE,
  COMING_SOON_PLACEHOLDER,
  COMING_SOON_SUBMIT,
  COMING_SOON_SUBMIT_PENDING,
  COMING_SOON_SUCCESS,
} from '../../constants/copy';
import { useJoinWaitlist } from '../../hooks/use-waitlist';

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : COMING_SOON_ERROR_FALLBACK;
}

/** The final section: a gradient-swept "Coming soon" headline and an email waitlist form. */
export function ComingSoonBanner() {
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState('');
  const join = useJoinWaitlist();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) join.mutate({ email: email.trim() });
  };

  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-20 text-center">
      <motion.h2
        className="bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl"
        style={{ backgroundSize: '200% 100%' }}
        animate={reduceMotion ? undefined : { backgroundPosition: ['0% 50%', '200% 50%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      >
        {COMING_SOON_HEADLINE}
      </motion.h2>

      <p className="text-muted-foreground max-w-md text-base">{COMING_SOON_BODY}</p>

      {join.isSuccess ? (
        <p className="review-comment-reveal text-foreground text-base font-medium">
          {COMING_SOON_SUCCESS}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="flex w-full max-w-sm flex-col gap-3">
          <label htmlFor="waitlist-email" className="sr-only">
            Email address
          </label>
          <div className="flex gap-2">
            <components.Input
              id="waitlist-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={COMING_SOON_PLACEHOLDER}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <components.Button type="submit" disabled={join.isPending}>
              {join.isPending ? COMING_SOON_SUBMIT_PENDING : COMING_SOON_SUBMIT}
            </components.Button>
          </div>
          <authComponents.FormError message={join.isError ? errorMessage(join.error) : null} />
        </form>
      )}
    </section>
  );
}
