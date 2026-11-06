import { z } from 'zod';
import { OTP_DIGITS } from './auth.constants.js';

export const emailField = z
  .email()
  .max(320)
  .transform((value) => value.trim().toLowerCase());

export const requestOtpSchema = z.object({ email: emailField });

export const verifyOtpSchema = z.object({
  email: emailField,
  code: z.string().regex(new RegExp(`^\\d{${OTP_DIGITS}}$`), `Enter the ${OTP_DIGITS}-digit code`),
});

export const googleSignInSchema = z.object({
  credential: z.string().min(1),
});

export type RequestOtpDto = z.infer<typeof requestOtpSchema>;
export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;
export type GoogleSignInDto = z.infer<typeof googleSignInSchema>;
