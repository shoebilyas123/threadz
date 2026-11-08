import { api } from '@/globals';

export interface JoinWaitlistInput {
  email: string;
}

export interface JoinWaitlistResult {
  joined: true;
}

export function joinWaitlist(input: JoinWaitlistInput): Promise<JoinWaitlistResult> {
  return api.apiJson<JoinWaitlistResult>('/waitlist', 'POST', input);
}
