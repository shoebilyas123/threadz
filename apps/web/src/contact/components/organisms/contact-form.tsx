import {
  CONTACT_CATEGORIES,
  CONTACT_CATEGORY_LABELS,
  type ContactCategory,
} from '@brainstormer/shared';
import { components as authComponents, constants as authConstants, lib as authLib } from '@/auth';
import { Hooks, components } from '@/globals';
import { type FormEvent, useState } from 'react';
import {
  CONTACT_CATEGORY_LABEL,
  CONTACT_CODE_LABEL,
  CONTACT_CODE_SENT_HINT,
  CONTACT_DISABLED_NEED_CODE,
  CONTACT_DISABLED_NEED_EMAIL,
  CONTACT_DISABLED_NEED_MESSAGE,
  CONTACT_DISABLED_NEED_NAME,
  CONTACT_EMAIL_LABEL,
  CONTACT_ERROR_FALLBACK,
  CONTACT_MESSAGE_LABEL,
  CONTACT_NAME_LABEL,
  CONTACT_SEND_ANOTHER,
  CONTACT_SEND_CODE,
  CONTACT_SEND_CODE_PENDING,
  CONTACT_SUBMIT,
  CONTACT_SUBMIT_PENDING,
  CONTACT_SUCCESS,
} from '../../constants/copy';
import { useRequestContactOtp, useSubmitContactMessage } from '../../hooks/use-contact';

export function ContactForm() {
  const { user } = Hooks.useSession();
  const loggedIn = Boolean(user);

  const [name, setName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const email = loggedIn ? (user?.email ?? '') : emailInput;
  const [category, setCategory] = useState<ContactCategory>('BUG');
  const [message, setMessage] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  const requestCode = useRequestContactOtp();
  const submit = useSubmitContactMessage();

  const canSendCode = !loggedIn && !codeSent && email.trim().length > 0;
  const formFilled = name.trim().length > 0 && email.trim().length > 0 && message.trim().length > 0;
  const needsCode = !loggedIn;
  const codeFilled = !needsCode || (codeSent && code.length === authConstants.OTP_DIGITS);
  const canSubmit = formFilled && codeFilled && !submit.isPending;

  const sendCodeDisabledReason = canSendCode ? null : CONTACT_DISABLED_NEED_EMAIL;
  const submitDisabledReason = (() => {
    if (!name.trim()) return CONTACT_DISABLED_NEED_NAME;
    if (!email.trim()) return CONTACT_DISABLED_NEED_EMAIL;
    if (!message.trim()) return CONTACT_DISABLED_NEED_MESSAGE;
    if (!codeFilled) return CONTACT_DISABLED_NEED_CODE;
    return null;
  })();

  const sendCode = () => {
    if (!email.trim()) return;
    requestCode.mutate(email.trim(), { onSuccess: () => setCodeSent(true) });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    submit.mutate({
      name: name.trim(),
      email: email.trim(),
      category,
      message: message.trim(),
      ...(needsCode ? { code } : {}),
    });
  };

  const failure = requestCode.error ?? submit.error;

  const sendAnother = () => {
    setCategory('BUG');
    setMessage('');
    setCode('');
    setCodeSent(false);
    requestCode.reset();
    submit.reset();
  };

  if (submit.isSuccess) {
    return (
      <div className="space-y-4">
        <p className="text-foreground text-base font-medium">{CONTACT_SUCCESS}</p>
        <components.Button type="button" variant="outline" className="w-full" onClick={sendAnother}>
          {CONTACT_SEND_ANOTHER}
        </components.Button>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div className="space-y-2">
        <components.Label htmlFor="contact-name">{CONTACT_NAME_LABEL}</components.Label>
        <components.Input
          id="contact-name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <components.Label htmlFor="contact-email">{CONTACT_EMAIL_LABEL}</components.Label>
        <components.Input
          id="contact-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmailInput(event.target.value)}
          disabled={loggedIn}
          required
        />
      </div>

      <div className="space-y-2">
        <components.Label htmlFor="contact-category">{CONTACT_CATEGORY_LABEL}</components.Label>
        <components.Select
          value={category}
          onValueChange={(value) => setCategory(value as ContactCategory)}
        >
          <components.SelectTrigger id="contact-category">
            <components.SelectValue />
          </components.SelectTrigger>
          <components.SelectContent>
            {CONTACT_CATEGORIES.map((value) => (
              <components.SelectItem key={value} value={value}>
                {CONTACT_CATEGORY_LABELS[value]}
              </components.SelectItem>
            ))}
          </components.SelectContent>
        </components.Select>
      </div>

      <div className="space-y-2">
        <components.Label htmlFor="contact-message">{CONTACT_MESSAGE_LABEL}</components.Label>
        <components.Textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
        />
      </div>

      {needsCode && codeSent ? (
        <div className="space-y-2">
          <components.Label htmlFor="contact-code">{CONTACT_CODE_LABEL}</components.Label>
          <p className="text-muted-foreground text-xs">{CONTACT_CODE_SENT_HINT}</p>
          <components.Input
            id="contact-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={authConstants.OTP_DIGITS}
            placeholder="000000"
            className="font-mono tracking-[0.3em]"
            value={code}
            onChange={(event) => setCode(event.target.value.replaceAll(/\D/g, ''))}
          />
        </div>
      ) : null}

      <authComponents.FormError
        message={failure ? authLib.errorMessage(failure, CONTACT_ERROR_FALLBACK) : null}
      />

      {needsCode && !codeSent ? (
        <div className="space-y-1.5">
          <components.Button
            type="button"
            className="w-full"
            disabled={!canSendCode || requestCode.isPending}
            onClick={sendCode}
          >
            {requestCode.isPending ? CONTACT_SEND_CODE_PENDING : CONTACT_SEND_CODE}
          </components.Button>
          {sendCodeDisabledReason && !requestCode.isPending ? (
            <output className="text-muted-foreground text-xs">{sendCodeDisabledReason}</output>
          ) : null}
        </div>
      ) : (
        <div className="space-y-1.5">
          <components.Button type="submit" className="w-full" disabled={!canSubmit}>
            {submit.isPending ? CONTACT_SUBMIT_PENDING : CONTACT_SUBMIT}
          </components.Button>
          {submitDisabledReason && !submit.isPending ? (
            <output className="text-muted-foreground text-xs">{submitDisabledReason}</output>
          ) : null}
        </div>
      )}
    </form>
  );
}
