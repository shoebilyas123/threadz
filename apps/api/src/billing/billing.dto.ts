import { CURRENCIES, SUBSCRIPTION_INTERVALS } from '@brainstormer/shared';
import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  interval: z.enum(SUBSCRIPTION_INTERVALS),
  currency: z.enum(CURRENCIES),
});

export type CreateSubscriptionDto = z.infer<typeof createSubscriptionSchema>;
