import { useMutation } from '@tanstack/react-query';
import { joinWaitlist } from '../api/waitlist';

/**
 * Joins the waitlist with an email address.
 * @returns A mutation taking the email address.
 */
export function useJoinWaitlist() {
  return useMutation({ mutationFn: joinWaitlist });
}
