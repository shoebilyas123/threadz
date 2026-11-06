import {
  REVIEW_INTERVAL_MAX_SEC,
  REVIEW_INTERVAL_MIN_SEC,
  REVIEW_MODES,
  REVIEW_TYPES,
} from '@brainstormer/shared';
import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    avatarFileId: z.uuid().nullable().optional(),
    onboard: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export const updateReviewSettingsSchema = z.object({
  mode: z.enum(REVIEW_MODES),
  intervalSec: z.coerce.number().int().min(REVIEW_INTERVAL_MIN_SEC).max(REVIEW_INTERVAL_MAX_SEC),
  types: z.array(z.enum(REVIEW_TYPES)).min(1, 'Pick at least one review type'),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type UpdateReviewSettingsDto = z.infer<typeof updateReviewSettingsSchema>;
