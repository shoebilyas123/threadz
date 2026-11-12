import { useMutation } from '@tanstack/react-query';
import { requestContactOtp, submitContactMessage } from '../api/contact';

/**
 * Sends a verification code to confirm an anonymous visitor owns their email.
 * @returns A mutation taking the email address.
 */
export function useRequestContactOtp() {
  return useMutation({ mutationFn: requestContactOtp });
}

/**
 * Submits the contact form.
 * @returns A mutation taking the form fields.
 */
export function useSubmitContactMessage() {
  return useMutation({ mutationFn: submitContactMessage });
}
