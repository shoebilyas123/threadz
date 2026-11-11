import type { ReviewPromptParts } from '@brainstormer/shared';
import type { TextBlockParam } from '@anthropic-ai/sdk/resources/messages';

/**
 * Turns prompt parts into Anthropic text blocks, caching up to the last earlier-note block so a
 * growing note keeps reusing the prefix it already paid for.
 * @param parts The earlier-note blocks and the task text that follows them.
 * @returns One text block per earlier-note block, then the task.
 */
export function toContentBlocks(parts: ReviewPromptParts): TextBlockParam[] {
  const lastIndex = parts.contextBlocks.length - 1;
  const context = parts.contextBlocks.map((text, index): TextBlockParam =>
    index === lastIndex
      ? { type: 'text', text, cache_control: { type: 'ephemeral' } }
      : { type: 'text', text },
  );

  return [...context, { type: 'text', text: parts.task }];
}
