import {
  REVIEW_CONTEXT_MAX_WORDS_LOCAL,
  REVIEW_DEDUP_MAX_FINDINGS,
  assembleReviewContext,
  collectPriorFindings,
} from '@brainstormer/shared';
import type { ReviewRecord } from '../types/review';

/**
 * Builds what a local BYO model sees besides the text under review, since its call never reaches
 * the server: the note text before it as paragraphs within the local word budget, and the
 * findings already reported.
 * @param priorText The note's plain text before the text under review.
 * @param reviews The note's saved reviews, oldest first, if loaded.
 * @returns The earlier paragraphs and the earlier findings.
 */
export function buildLocalReviewContext(
  priorText: string,
  reviews: ReviewRecord[] | undefined,
): { priorBlocks: string[]; priorFindings: string[] } {
  const paragraphs = priorText.split('\n').map((text) => ({ text }));
  const outputs = (reviews ?? []).filter((review) => review.kind !== 'ASK').map((r) => r.output);

  return {
    priorBlocks: assembleReviewContext(paragraphs, REVIEW_CONTEXT_MAX_WORDS_LOCAL),
    priorFindings: collectPriorFindings(outputs, REVIEW_DEDUP_MAX_FINDINGS),
  };
}
