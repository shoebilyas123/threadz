import type { ContactCategory } from '@brainstormer/shared';
import { api } from '@/globals';

export interface SubmitContactMessageInput {
  name: string;
  email: string;
  category: ContactCategory;
  message: string;
  code?: string;
}

/**
 * Asks the API to email a verification code to confirm the sender owns the address.
 * @param email The address to verify.
 * @returns A promise that resolves once the code has been dispatched.
 */
export function requestContactOtp(email: string): Promise<{ sent: true }> {
  return api.apiJson<{ sent: true }>('/contact/otp/request', 'POST', { email });
}

/**
 * Submits a contact message. `code` is required unless the caller is signed in, in which case
 * the API trusts the session email and ignores both `email` and `code`.
 * @param input The form fields and, for anonymous senders, the verification code.
 * @returns A promise that resolves once the message has been stored.
 */
export function submitContactMessage(input: SubmitContactMessageInput): Promise<{ sent: true }> {
  return api.apiJson<{ sent: true }>('/contact', 'POST', input);
}
