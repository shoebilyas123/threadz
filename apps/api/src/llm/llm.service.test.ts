import type { AskPromptInput, ReviewPromptInput } from '@brainstormer/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.schema.js';
import type { AzureOpenAiClientService } from './azure-openai-client.service.js';
import { ReviewNotConfiguredException, ReviewUnavailableException } from './llm.errors.js';
import { LlmService } from './llm.service.js';

const parseMock = vi.hoisted(() => vi.fn<() => Promise<unknown>>());

vi.mock('@anthropic-ai/sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@anthropic-ai/sdk')>();
  class MockAnthropic {
    messages = { parse: parseMock };
  }
  return { ...actual, default: MockAnthropic };
});

const reviewInput: ReviewPromptInput = { noteSummary: null, text: 'text', types: ['FACT_CHECK'] };
const askInput: AskPromptInput = { noteSummary: null, text: 'text', question: 'why?' };

const reviewOutput = {
  resolvedByContext: [],
  factCheck: ['a'],
  misleading: [],
  wrongAssumptions: [],
  summary: 's',
};
const askOutput = { answer: ['a'], summary: 's' };

const azureResult = {
  output: reviewOutput,
  inputTokens: 10,
  outputTokens: 5,
  model: 'gpt-4.1-mini',
};

function makeAzure(isConfigured: boolean) {
  return {
    isConfigured,
    review: vi.fn<() => Promise<unknown>>(),
    ask: vi.fn<() => Promise<unknown>>(),
  };
}

function makeService(azure: ReturnType<typeof makeAzure>, anthropicKey?: string) {
  const env = { ANTHROPIC_API_KEY: anthropicKey } as Env;
  return new LlmService(env, azure as unknown as AzureOpenAiClientService);
}

describe('LlmService provider selection', () => {
  beforeEach(() => {
    parseMock.mockReset();
    parseMock.mockResolvedValue({
      parsed_output: reviewOutput,
      usage: { input_tokens: 20, output_tokens: 8 },
    });
  });

  it('uses Azure when it is configured and succeeds', async () => {
    const azure = makeAzure(true);
    azure.review.mockResolvedValue(azureResult);

    const result = await makeService(azure, 'anthropic-key').review(reviewInput);

    expect(result).toEqual(azureResult);
    expect(parseMock).not.toHaveBeenCalled();
  });

  it('falls back to Anthropic when Azure fails', async () => {
    const azure = makeAzure(true);
    azure.review.mockRejectedValue(new Error('Azure OpenAI responded with 429'));

    const result = await makeService(azure, 'anthropic-key').review(reviewInput);

    expect(parseMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ output: reviewOutput, model: 'claude-haiku-5-5' });
  });

  it('falls back to Anthropic for ask calls too', async () => {
    const azure = makeAzure(true);
    azure.ask.mockRejectedValue(new Error('timed out'));
    parseMock.mockResolvedValue({
      parsed_output: askOutput,
      usage: { input_tokens: 4, output_tokens: 2 },
    });

    const result = await makeService(azure, 'anthropic-key').ask(askInput);

    expect(result).toMatchObject({ output: askOutput, inputTokens: 4, outputTokens: 2 });
  });

  it('reports unavailable when Azure fails and there is no Anthropic fallback', async () => {
    const azure = makeAzure(true);
    azure.review.mockRejectedValue(new Error('boom'));

    await expect(makeService(azure).review(reviewInput)).rejects.toBeInstanceOf(
      ReviewUnavailableException,
    );
    expect(parseMock).not.toHaveBeenCalled();
  });

  it('uses Anthropic alone when Azure is not configured', async () => {
    const azure = makeAzure(false);

    const result = await makeService(azure, 'anthropic-key').review(reviewInput);

    expect(azure.review).not.toHaveBeenCalled();
    expect(result.model).toBe('claude-haiku-5-5');
  });

  it('reports not configured when neither provider is configured', async () => {
    const azure = makeAzure(false);
    const service = makeService(azure);

    await expect(service.review(reviewInput)).rejects.toBeInstanceOf(ReviewNotConfiguredException);
    await expect(service.ask(askInput)).rejects.toBeInstanceOf(ReviewNotConfiguredException);
  });
});
