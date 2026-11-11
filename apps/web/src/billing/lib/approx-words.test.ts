import { describe, expect, it } from 'vitest';
import { approxWordsForUnits } from './approx-words';

describe('approxWordsForUnits', () => {
  it('converts units to words and rounds to the nearest thousand', () => {
    expect(approxWordsForUnits(516)).toBe(62000);
    expect(approxWordsForUnits(16)).toBe(2000);
  });
});
