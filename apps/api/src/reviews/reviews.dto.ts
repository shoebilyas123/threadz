import { REVIEW_TYPES, askOutputSchema, reviewOutputSchema } from '@brainstormer/shared';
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

// A local BYO review: the browser already called the user's own local LLM and validated the
// output against these same schemas - the server re-validates rather than trusting the client.
export const createLocalReviewSchema = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('AUTO'),
      ...anchorFields,
      types: z.array(z.enum(REVIEW_TYPES)).min(1),
      output: reviewOutputSchema,
    }),
    z.object({
      kind: z.literal('MANUAL'),
      ...anchorFields,
      types: z.array(z.enum(REVIEW_TYPES)).min(1),
      output: reviewOutputSchema,
    }),
    z.object({
      kind: z.literal('ASK'),
      ...anchorFields,
      question: z.string().trim().min(1).max(500),
      output: askOutputSchema,
    }),
  ])
  .refine((value) => value.anchorTo > value.anchorFrom, {
    message: 'anchorTo must be after anchorFrom',
    path: ['anchorTo'],
  });

export type CreateLocalReviewDto = z.infer<typeof createLocalReviewSchema>;

export const updateReviewAnchorSchema = z
  .object({
    anchorFrom: z.number().int().nonnegative(),
    anchorTo: z.number().int().nonnegative(),
  })
  .refine((value) => value.anchorTo >= value.anchorFrom, {
    message: 'anchorTo must not be before anchorFrom',
    path: ['anchorTo'],
  });

export type UpdateReviewAnchorDto = z.infer<typeof updateReviewAnchorSchema>;
