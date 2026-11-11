import { describe, expect, it } from 'vitest';
import { toContentBlocks } from './prompt-blocks.js';

describe('toContentBlocks', () => {
  it('sends only the task, uncached, when there is no earlier context', () => {
    expect(toContentBlocks({ contextBlocks: [], task: 'Task.' })).toEqual([
      { type: 'text', text: 'Task.' },
    ]);
  });

  it('keeps one block per earlier block, in order, followed by the task', () => {
    const blocks = toContentBlocks({ contextBlocks: ['One.', 'Two.', 'Three.'], task: 'Task.' });

    expect(blocks.map((block) => block.text)).toEqual(['One.', 'Two.', 'Three.', 'Task.']);
  });

  it('marks only the last earlier block as the cache breakpoint', () => {
    const blocks = toContentBlocks({ contextBlocks: ['One.', 'Two.', 'Three.'], task: 'Task.' });

    expect(blocks.map((block) => block.cache_control)).toEqual([
      undefined,
      undefined,
      { type: 'ephemeral' },
      undefined,
    ]);
  });
});
