import { WORDS_PER_UNIT } from '../constants/review.js';

/**
 * Counts whitespace-separated words in a piece of text.
 * @param text Text to measure.
 * @returns Number of words, 0 for blank text.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

/**
 * Converts a word count into billable review units.
 * @param words Words sent to the model.
 * @returns One unit per started block of WORDS_PER_UNIT words, minimum 1.
 */
export function reviewUnits(words: number): number {
  return Math.max(1, Math.ceil(words / WORDS_PER_UNIT));
}
