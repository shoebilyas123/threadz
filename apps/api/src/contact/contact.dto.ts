import { CONTACT_CATEGORIES } from '@brainstormer/shared';
import { z } from 'zod';
import { emailField } from '../auth/auth.dto.js';
import { OTP_DIGITS } from '../auth/auth.constants.js';

export const requestContactOtpSchema = z.object({ email: emailField });

export type RequestContactOtpDto = z.infer<typeof requestContactOtpSchema>;

export const submitContactMessageSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: emailField,
  category: z.enum(CONTACT_CATEGORIES),
  message: z.string().trim().min(1).max(5000),
  code: z
    .string()
    .regex(new RegExp(`^\\d{${OTP_DIGITS}}$`), `Enter the ${OTP_DIGITS}-digit code`)
    .optional(),
});

export type SubmitContactMessageDto = z.infer<typeof submitContactMessageSchema>;
