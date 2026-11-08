import { describe, expect, it } from 'vitest';
import { countWords, reviewUnits } from './review-units.js';

describe('countWords', () => {
  it('returns 0 for blank text', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t ')).toBe(0);
  });

  it('counts words separated by any whitespace', () => {
    expect(countWords('one')).toBe(1);
    expect(countWords(' one   two\nthree\tfour ')).toBe(4);
  });
});

describe('reviewUnits', () => {
  it('charges at least one unit', () => {
    expect(reviewUnits(0)).toBe(1);
    expect(reviewUnits(1)).toBe(1);
  });

  it('charges one unit per started block of 120 words', () => {
    expect(reviewUnits(120)).toBe(1);
    expect(reviewUnits(121)).toBe(2);
    expect(reviewUnits(240)).toBe(2);
    expect(reviewUnits(241)).toBe(3);
  });
});
