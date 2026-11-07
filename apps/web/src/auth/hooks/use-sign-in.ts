import { api } from '@/globals';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { requestOtp, signInWithGoogle, verifyOtp } from '../api/auth';

function useAfterSignIn() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async () => {
    await queryClient.invalidateQueries({ queryKey: api.meKey });
    const user = await queryClient.fetchQuery({ queryKey: api.meKey, queryFn: api.fetchMe });
    await navigate(user.onboarded ? '/app' : '/setup', { replace: true });
  };
}

/**
 * Asks the API to email a sign-in code.
 * @returns A mutation taking the email address.
 */
export function useRequestOtp() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: requestOtp,
    onSuccess: (_result, email) =>
      navigate(`/login/verify?email=${encodeURIComponent(email)}`, { replace: false }),
  });
}

/**
 * Exchanges an emailed code for a session.
 * @returns A mutation taking the email and the code.
 */
export function useVerifyOtp() {
  const afterSignIn = useAfterSignIn();

  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) => verifyOtp(email, code),
    onSuccess: afterSignIn,
  });
}

/**
 * Exchanges a Google credential for a session.
 * @returns A mutation taking the Google ID token.
 */
export function useGoogleSignIn() {
  const afterSignIn = useAfterSignIn();

  return useMutation({
    mutationFn: signInWithGoogle,
    onSuccess: afterSignIn,
  });
}
