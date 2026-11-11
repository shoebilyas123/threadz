import { describe, expect, it } from 'vitest';
import type { ReviewRecord } from '../types/review';
import { buildLocalReviewContext } from './local-review-context';

const review = (kind: ReviewRecord['kind'], output: ReviewRecord['output']): ReviewRecord => ({
  id: 'r',
  kind,
  source: 'BYO_LOCAL',
  anchorFrom: 0,
  anchorTo: 1,
  reviewedText: 'x',
  question: null,
  output,
  createdAt: '2026-11-10T00:00:00.000Z',
});

const findings = (factCheck: string[]) => ({
  factCheck,
  misleading: [],
  wrongAssumptions: [],
  summary: 'S.',
});

describe('buildLocalReviewContext', () => {
  it('splits the earlier text into paragraphs, in order', () => {
    const { priorBlocks } = buildLocalReviewContext('First para.\nSecond para.', []);

    expect(priorBlocks).toEqual(['First para.', 'Second para.']);
  });

  it('keeps only the most recent paragraphs once over the local word budget', () => {
    const long = Array.from({ length: 1001 }, (_, i) => `w${i}`).join(' ');
    const { priorBlocks } = buildLocalReviewContext(`${long}\nRecent para.`, []);

    expect(priorBlocks).toEqual(['Recent para.']);
  });

  it('returns no context for an empty note', () => {
    expect(buildLocalReviewContext('', undefined)).toEqual({ priorBlocks: [], priorFindings: [] });
  });

  it('reports earlier findings oldest first', () => {
    const reviews = [review('AUTO', findings(['Old.'])), review('MANUAL', findings(['New.']))];

    expect(buildLocalReviewContext('', reviews).priorFindings).toEqual(['Old.', 'New.']);
  });

  it('ignores Ask AI answers', () => {
    const reviews = [
      review('ASK', { answer: ['Yes.'], summary: 'S.' }),
      review('AUTO', findings(['Kept.'])),
    ];

    expect(buildLocalReviewContext('', reviews).priorFindings).toEqual(['Kept.']);
  });

  it('copes with reviews that have not loaded yet', () => {
    expect(buildLocalReviewContext('Text.', undefined).priorFindings).toEqual([]);
  });
});
