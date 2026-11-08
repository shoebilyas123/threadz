import { CURRENCIES, SUBSCRIPTION_INTERVALS } from '@brainstormer/shared';
import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  interval: z.enum(SUBSCRIPTION_INTERVALS),
  currency: z.enum(CURRENCIES),
});

export type CreateSubscriptionDto = z.infer<typeof createSubscriptionSchema>;

export const confirmPaymentSchema = z.object({
  razorpayPaymentId: z.string().min(1),
  razorpaySubscriptionId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export type ConfirmPaymentDto = z.infer<typeof confirmPaymentSchema>;
