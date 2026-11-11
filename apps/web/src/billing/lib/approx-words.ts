import { WORDS_PER_UNIT } from '@brainstormer/shared';

/**
 * Estimates how many words of writing a unit allowance covers, rounded to the nearest thousand.
 * @param units A unit allowance.
 * @returns Approximate words of writing.
 */
export function approxWordsForUnits(units: number): number {
  return Math.round((units * WORDS_PER_UNIT) / 1000) * 1000;
}
