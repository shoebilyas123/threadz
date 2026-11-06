import { z } from 'zod';

export const reviewOutputSchema = z.object({
  factCheck: z.array(z.string()),
  misleading: z.array(z.string()),
  wrongAssumptions: z.array(z.string()),
  suggestions: z.array(z.string()),
  summary: z.string(),
});

export const askOutputSchema = z.object({
  answer: z.array(z.string()),
  summary: z.string(),
});

export type ReviewOutput = z.infer<typeof reviewOutputSchema>;
export type AskOutput = z.infer<typeof askOutputSchema>;

/**
 * Checks whether a review found nothing worth showing.
 * @param output The model's structured review output.
 * @returns True when every finding list is empty.
 */
export function isEmptyReviewOutput(output: ReviewOutput): boolean {
  return (
    output.factCheck.length === 0 &&
    output.misleading.length === 0 &&
    output.wrongAssumptions.length === 0 &&
    output.suggestions.length === 0
  );
}
