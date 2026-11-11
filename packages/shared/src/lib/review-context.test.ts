import { describe, expect, it } from 'vitest';
import { assembleReviewContext, collectPriorFindings } from './review-context.js';

const block = (text: string) => ({ text });

describe('assembleReviewContext', () => {
  it('keeps every block in document order when they fit the budget', () => {
    expect(assembleReviewContext([block('one two'), block('three four')], 10)).toEqual([
      'one two',
      'three four',
    ]);
  });

  it('drops the oldest blocks first when over budget', () => {
    const blocks = [block('a b c'), block('d e f'), block('g h i')];

    expect(assembleReviewContext(blocks, 6)).toEqual(['d e f', 'g h i']);
  });

  it('stops at the first block that does not fit instead of skipping to older ones', () => {
    const blocks = [block('a b'), block('c d e f g h i j'), block('k l')];

    expect(assembleReviewContext(blocks, 4)).toEqual(['k l']);
  });

  it('keeps nothing when the newest block alone exceeds the budget', () => {
    expect(assembleReviewContext([block('a b'), block('c d e f g')], 3)).toEqual([]);
  });

  it('ignores blank blocks', () => {
    expect(assembleReviewContext([block('   '), block('one'), block('')], 10)).toEqual(['one']);
  });

  it('returns nothing for no blocks', () => {
    expect(assembleReviewContext([], 10)).toEqual([]);
  });
});

const output = (
  factCheck: string[],
  misleading: string[] = [],
  wrongAssumptions: string[] = [],
) => ({
  resolvedByContext: [],
  factCheck,
  misleading,
  wrongAssumptions,
  summary: 'S.',
});

describe('collectPriorFindings', () => {
  it('flattens every category across reviews, oldest first', () => {
    const outputs = [output(['a'], ['b']), output([], [], ['c'])];

    expect(collectPriorFindings(outputs, 10)).toEqual(['a', 'b', 'c']);
  });

  it('keeps only the most recent findings when over the limit', () => {
    const outputs = [output(['a', 'b']), output(['c', 'd'])];

    expect(collectPriorFindings(outputs, 3)).toEqual(['b', 'c', 'd']);
  });

  it('skips outputs that are not review outputs, such as Ask answers', () => {
    const outputs = [{ answer: ['Yes.'], summary: 'S.' }, null, output(['a'])];

    expect(collectPriorFindings(outputs, 10)).toEqual(['a']);
  });

  it('reads a review saved before resolvedByContext existed', () => {
    const legacy = { factCheck: ['a'], misleading: [], wrongAssumptions: [], summary: 'S.' };

    expect(collectPriorFindings([legacy], 10)).toEqual(['a']);
  });

  it('returns nothing for no outputs', () => {
    expect(collectPriorFindings([], 10)).toEqual([]);
  });
});
