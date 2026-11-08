import { describe, expect, it } from 'vitest';
import { isEmptyReviewOutput, reviewOutputSchema } from './review-output-schema.js';

describe('reviewOutputSchema', () => {
  it('accepts a well-formed review output', () => {
    const result = reviewOutputSchema.safeParse({
      factCheck: ['The claim about X is wrong'],
      misleading: [],
      wrongAssumptions: [],
      summary: 'A short summary.',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a missing field', () => {
    expect(reviewOutputSchema.safeParse({ factCheck: [], summary: 'x' }).success).toBe(false);
  });
});

describe('isEmptyReviewOutput', () => {
  it('is true when every category is empty', () => {
    expect(
      isEmptyReviewOutput({
        factCheck: [],
        misleading: [],
        wrongAssumptions: [],
        summary: 'Still a summary.',
      }),
    ).toBe(true);
  });

  it('is false when any category has a finding', () => {
    expect(
      isEmptyReviewOutput({
        factCheck: ['The claim about X is wrong'],
        misleading: [],
        wrongAssumptions: [],
        summary: 'A summary.',
      }),
    ).toBe(false);
  });
});
