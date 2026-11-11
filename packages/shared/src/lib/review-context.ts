import { reviewOutputSchema } from './review-output-schema.js';
import { countWords } from './review-units.js';

/**
 * Picks the most recent scanned blocks that fit a word budget, kept contiguous and in order.
 * @param blocks Scanned blocks, oldest first.
 * @param maxWords Word budget for the kept blocks combined.
 * @returns The kept block texts, oldest first.
 */
export function assembleReviewContext(blocks: { text: string }[], maxWords: number): string[] {
  const kept: string[] = [];
  let words = 0;

  for (const block of blocks.toReversed()) {
    if (block.text.trim() === '') continue;
    words += countWords(block.text);
    if (words > maxWords) break;
    kept.push(block.text);
  }

  return kept.toReversed();
}

/**
 * Flattens the findings of earlier reviews so a later review can avoid repeating them.
 * @param outputs Saved review outputs, oldest first; anything that is not a review output is skipped.
 * @param maxFindings Most findings to keep.
 * @returns The most recent findings, oldest first.
 */
export function collectPriorFindings(outputs: unknown[], maxFindings: number): string[] {
  const findings: string[] = [];

  for (const output of outputs) {
    const parsed = reviewOutputSchema.safeParse(output);
    if (!parsed.success) continue;
    findings.push(
      ...parsed.data.factCheck,
      ...parsed.data.misleading,
      ...parsed.data.wrongAssumptions,
    );
  }

  return findings.slice(-maxFindings);
}
