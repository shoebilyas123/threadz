import { BYO_PROVIDER_TYPES } from '@brainstormer/shared';
import { z } from 'zod';

export const putByoConfigSchema = z.object({
  enabled: z.boolean(),
  providerType: z.enum(BYO_PROVIDER_TYPES),
  baseUrl: z.url(),
  model: z.string().trim().min(1),
  // Omitted on an update that only changes baseUrl/model/enabled: the stored key is kept.
  apiKey: z.string().trim().min(1).optional(),
});

export type PutByoConfigDto = z.infer<typeof putByoConfigSchema>;
