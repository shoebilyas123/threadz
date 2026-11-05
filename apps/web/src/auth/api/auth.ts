import { api } from '@/globals';

export function requestOtp(email: string): Promise<{ sent: true }> {
  return api.apiJson<{ sent: true }>('/auth/otp/request', 'POST', { email });
}

export function verifyOtp(email: string, code: string): Promise<{ userId: string }> {
  return api.apiJson<{ userId: string }>('/auth/otp/verify', 'POST', { email, code });
}

export function signInWithGoogle(credential: string): Promise<{ userId: string }> {
  return api.apiJson<{ userId: string }>('/auth/google', 'POST', { credential });
}
