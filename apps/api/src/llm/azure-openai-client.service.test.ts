import type { AskPromptInput, ReviewPromptInput } from '@brainstormer/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.schema.js';
import { AzureOpenAiClientService } from './azure-openai-client.service.js';

const env = {
  AZURE_OPENAI_ENDPOINT: 'https://threadz.openai.azure.com/',
  AZURE_OPENAI_API_KEY: 'secret-key',
  AZURE_OPENAI_DEPLOYMENT: 'review',
  AZURE_OPENAI_API_VERSION: '2024-10-21',
} as Env;

const reviewInput: ReviewPromptInput = {
  noteSummary: null,
  text: 'The moon is made of cheese.',
  types: ['FACT_CHECK'],
};

const askInput: AskPromptInput = {
  noteSummary: null,
  text: 'The moon is made of cheese.',
  question: 'Is that true?',
};

const reviewOutput = {
  resolvedByContext: [],
  factCheck: ['The moon is not made of cheese.'],
  misleading: [],
  wrongAssumptions: [],
  summary: 'Moon claim.',
};

function completion(content: string | null, extra: Record<string, unknown> = {}) {
  return new Response(
    JSON.stringify({
      model: 'gpt-4.1-mini-2025-04-14',
      choices: [{ message: { content, ...extra } }],
      usage: { prompt_tokens: 120, completion_tokens: 30 },
    }),
    { status: 200 },
  );
}

describe('AzureOpenAiClientService', () => {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is configured only when endpoint, key and deployment are all set', () => {
    expect(new AzureOpenAiClientService(env).isConfigured).toBe(true);
    expect(
      new AzureOpenAiClientService({ ...env, AZURE_OPENAI_DEPLOYMENT: undefined }).isConfigured,
    ).toBe(false);
    expect(
      new AzureOpenAiClientService({ ...env, AZURE_OPENAI_ENDPOINT: undefined }).isConfigured,
    ).toBe(false);
  });

  it('posts a strict json_schema request to the deployment with the api-key header', async () => {
    fetchMock.mockResolvedValue(completion(JSON.stringify(reviewOutput)));

    await new AzureOpenAiClientService(env).review(reviewInput);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://threadz.openai.azure.com/openai/deployments/review/chat/completions?api-version=2024-10-21',
    );
    expect((init.headers as Record<string, string>)['api-key']).toBe('secret-key');
    expect(init.signal).toBeInstanceOf(AbortSignal);

    const body = JSON.parse(init.body as string) as {
      max_completion_tokens: number;
      messages: { role: string }[];
      response_format: {
        type: string;
        json_schema: {
          name: string;
          strict: boolean;
          schema: { additionalProperties: boolean; required: string[]; $schema?: string };
        };
      };
    };
    expect(body.max_completion_tokens).toBe(2048);
    expect(body.messages.map((message) => message.role)).toEqual(['system', 'user']);
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.$schema).toBeUndefined();
    expect(body.response_format.json_schema.schema.additionalProperties).toBe(false);
    expect(body.response_format.json_schema.schema.required).toEqual([
      'resolvedByContext',
      'factCheck',
      'misleading',
      'wrongAssumptions',
      'summary',
    ]);
  });

  it('returns the parsed output with token usage and the reported model', async () => {
    fetchMock.mockResolvedValue(completion(JSON.stringify(reviewOutput)));

    const result = await new AzureOpenAiClientService(env).review(reviewInput);

    expect(result).toEqual({
      output: reviewOutput,
      inputTokens: 120,
      outputTokens: 30,
      model: 'gpt-4.1-mini-2025-04-14',
    });
  });

  it('answers ask requests against the ask schema', async () => {
    fetchMock.mockResolvedValue(completion(JSON.stringify({ answer: ['No.'], summary: 'Moon.' })));

    const result = await new AzureOpenAiClientService(env).ask(askInput);

    expect(result.output).toEqual({ answer: ['No.'], summary: 'Moon.' });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as {
      response_format: { json_schema: { name: string } };
    };
    expect(body.response_format.json_schema.name).toBe('ask_output');
  });

  it('throws on a non-2xx response', async () => {
    fetchMock.mockResolvedValue(new Response('nope', { status: 429 }));
    await expect(new AzureOpenAiClientService(env).review(reviewInput)).rejects.toThrow(/429/);
  });

  it('throws when the request fails or times out', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    await expect(new AzureOpenAiClientService(env).review(reviewInput)).rejects.toThrow(
      /timed out/,
    );
  });

  it('throws when the model refuses', async () => {
    fetchMock.mockResolvedValue(completion(null, { refusal: 'I cannot help with that.' }));
    await expect(new AzureOpenAiClientService(env).review(reviewInput)).rejects.toThrow(/refused/);
  });

  it('throws on empty, non-JSON or schema-invalid content', async () => {
    const client = new AzureOpenAiClientService(env);

    fetchMock.mockResolvedValueOnce(completion(null));
    await expect(client.review(reviewInput)).rejects.toThrow(/empty/);

    fetchMock.mockResolvedValueOnce(completion('not json'));
    await expect(client.review(reviewInput)).rejects.toThrow(/JSON/);

    fetchMock.mockResolvedValueOnce(completion(JSON.stringify({ factCheck: 'wrong' })));
    await expect(client.review(reviewInput)).rejects.toThrow(/invalid_type/);
  });
});
