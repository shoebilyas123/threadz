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

  it('defaults resolvedByContext to empty when a provider omits it', () => {
    const result = reviewOutputSchema.parse({
      factCheck: [],
      misleading: [],
      wrongAssumptions: [],
      summary: 'x',
    });

    expect(result.resolvedByContext).toEqual([]);
  });

  it('keeps resolvedByContext when it is provided', () => {
    const result = reviewOutputSchema.parse({
      resolvedByContext: ['Qualifier already given in the first paragraph.'],
      factCheck: [],
      misleading: [],
      wrongAssumptions: [],
      summary: 'x',
    });

    expect(result.resolvedByContext).toEqual(['Qualifier already given in the first paragraph.']);
  });
});

describe('isEmptyReviewOutput', () => {
  it('is true when every category is empty', () => {
    expect(
      isEmptyReviewOutput({
        resolvedByContext: [],
        factCheck: [],
        misleading: [],
        wrongAssumptions: [],
        summary: 'Still a summary.',
      }),
    ).toBe(true);
  });

  it('is still true when the only content is points dropped as already resolved', () => {
    expect(
      isEmptyReviewOutput({
        resolvedByContext: ['Already qualified earlier.'],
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
        resolvedByContext: [],
        factCheck: ['The claim about X is wrong'],
        misleading: [],
        wrongAssumptions: [],
        summary: 'A summary.',
      }),
    ).toBe(false);
  });
});
