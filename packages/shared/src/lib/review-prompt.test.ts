import { describe, expect, it } from 'vitest';
import {
  buildAskUserMessage,
  buildAskUserMessageParts,
  buildReviewSystemPrompt,
  buildReviewUserMessage,
  buildReviewUserMessageParts,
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

  it('tells the model to suppress points the earlier note already resolves', () => {
    const prompt = buildReviewSystemPrompt();
    expect(prompt).toContain('<note_so_far>');
    expect(prompt).toContain('resolvedByContext');
    expect(prompt).toContain('<already_reported>');
  });

  it('no longer claims the summary is the only context', () => {
    expect(buildReviewSystemPrompt()).not.toContain('only context the next review will have');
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

  it('omits note_so_far and already_reported when there is no earlier context', () => {
    const message = buildReviewUserMessage({
      noteSummary: null,
      text: 'Hello',
      types: ['FACT_CHECK'],
    });
    expect(message).not.toContain('<note_so_far>');
    expect(message).not.toContain('<already_reported>');
  });

  it('includes earlier blocks in order and the findings already reported', () => {
    const message = buildReviewUserMessage({
      noteSummary: null,
      priorBlocks: ['First paragraph.', 'Second paragraph.'],
      priorFindings: ['X is overstated.'],
      text: 'Third paragraph.',
      types: ['MISLEADING'],
    });

    expect(message.indexOf('First paragraph.')).toBeLessThan(message.indexOf('Second paragraph.'));
    expect(message.indexOf('Second paragraph.')).toBeLessThan(message.indexOf('Third paragraph.'));
    expect(message).toContain('</note_so_far>');
    expect(message).toContain('- X is overstated.');
  });
});

describe('buildReviewUserMessageParts', () => {
  const base = {
    noteSummary: 'Summary.',
    priorFindings: ['Old finding.'],
    text: 'Newest text.',
    types: ['FACT_CHECK' as const],
  };

  it('puts each earlier block in its own context entry and the new text only in the task', () => {
    const parts = buildReviewUserMessageParts({ ...base, priorBlocks: ['One.', 'Two.'] });

    expect(parts.contextBlocks).toHaveLength(2);
    expect(parts.contextBlocks[0]).toContain('One.');
    expect(parts.contextBlocks[1]).toContain('Two.');
    expect(parts.contextBlocks.join('')).not.toContain('Newest text.');
    expect(parts.task).toContain('Newest text.');
    expect(parts.task).toContain('Old finding.');
  });

  it('keeps earlier entries byte-identical when another block is appended', () => {
    const before = buildReviewUserMessageParts({ ...base, priorBlocks: ['One.', 'Two.'] });
    const after = buildReviewUserMessageParts({ ...base, priorBlocks: ['One.', 'Two.', 'Three.'] });

    expect(after.contextBlocks.slice(0, 2)).toEqual(before.contextBlocks);
  });

  it('has no context entries for a note with nothing reviewed yet', () => {
    expect(buildReviewUserMessageParts(base).contextBlocks).toEqual([]);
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

  it('includes earlier blocks as context', () => {
    const parts = buildAskUserMessageParts({
      noteSummary: null,
      priorBlocks: ['Earlier text.'],
      text: 'The selected sentence.',
      question: 'Is this accurate?',
    });

    expect(parts.contextBlocks.join('')).toContain('Earlier text.');
    expect(parts.task).toContain('</note_so_far>');
    expect(parts.task).toContain('The selected sentence.');
  });
});
