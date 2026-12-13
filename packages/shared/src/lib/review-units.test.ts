import { describe, expect, it } from 'vitest';
import { countWords } from './review-units.js';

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
