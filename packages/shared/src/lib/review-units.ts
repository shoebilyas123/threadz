/**
 * Counts whitespace-separated words in a piece of text.
 * @param text Text to measure.
 * @returns Number of words, 0 for blank text.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}
