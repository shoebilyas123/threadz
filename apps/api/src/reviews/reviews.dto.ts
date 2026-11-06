import { REVIEW_TYPES } from '@brainstormer/shared';
import { z } from 'zod';

const anchorFields = {
  noteId: z.uuid(),
  anchorFrom: z.number().int().nonnegative(),
  anchorTo: z.number().int().positive(),
  text: z.string().min(1),
};

export const createReviewSchema = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('AUTO'),
      ...anchorFields,
      types: z.array(z.enum(REVIEW_TYPES)).min(1),
    }),
    z.object({
      kind: z.literal('MANUAL'),
      ...anchorFields,
      types: z.array(z.enum(REVIEW_TYPES)).min(1),
    }),
    z.object({
      kind: z.literal('ASK'),
      ...anchorFields,
      question: z.string().trim().min(1).max(500),
    }),
  ])
  .refine((value) => value.anchorTo > value.anchorFrom, {
    message: 'anchorTo must be after anchorFrom',
    path: ['anchorTo'],
  });

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
