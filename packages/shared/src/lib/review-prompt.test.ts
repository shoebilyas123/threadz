import { describe, expect, it } from 'vitest';
import {
  buildAskUserMessage,
  buildReviewSystemPrompt,
  buildReviewUserMessage,
} from './review-prompt.js';

describe('buildReviewSystemPrompt', () => {
  it('is a stable, non-empty prompt', () => {
    const prompt = buildReviewSystemPrompt();
    expect(prompt.length).toBeGreaterThan(100);
    expect(prompt).toBe(buildReviewSystemPrompt());
  });

  it('instructs English-only output regardless of note language', () => {
    expect(buildReviewSystemPrompt()).toMatch(/English/);
  });
});

describe('buildReviewUserMessage', () => {
  it('includes the summary, requested categories and the text', () => {
    const message = buildReviewUserMessage({
      noteSummary: 'Earlier the note discussed X.',
      text: 'New paragraph about Y.',
      types: ['FACT_CHECK', 'WRONG_ASSUMPTION'],
    });

    expect(message).toContain('Earlier the note discussed X.');
    expect(message).toContain('FACT_CHECK, WRONG_ASSUMPTION');
    expect(message).toContain('New paragraph about Y.');
  });

  it('marks a missing summary clearly instead of leaving it blank', () => {
    const message = buildReviewUserMessage({
      noteSummary: null,
      text: 'Hello',
      types: ['FACT_CHECK'],
    });
    expect(message).toContain('no summary yet');
  });
});

describe('buildAskUserMessage', () => {
  it('includes the selection and the question', () => {
    const message = buildAskUserMessage({
      noteSummary: null,
      text: 'The selected sentence.',
      question: 'Is this accurate?',
    });

    expect(message).toContain('The selected sentence.');
    expect(message).toContain('Is this accurate?');
  });
});
