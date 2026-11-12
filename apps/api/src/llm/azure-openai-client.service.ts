import {
  type AskOutput,
  type AskPromptInput,
  type ReviewOutput,
  type ReviewPromptInput,
  type ReviewPromptParts,
  askOutputSchema,
  buildAskUserMessageParts,
  buildReviewSystemPrompt,
  buildReviewUserMessageParts,
  joinPromptParts,
  reviewOutputSchema,
} from '@brainstormer/shared';
import { Inject, Injectable } from '@nestjs/common';
import { type ZodType, z } from 'zod';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import type { LlmCallResult } from './llm.types.js';

const MAX_COMPLETION_TOKENS = 2048;
const REQUEST_TIMEOUT_MS = 30_000;

interface ChatCompletionResponse {
  model?: string;
  choices?: { message?: { content?: string | null; refusal?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

/** Calls the Azure OpenAI deployment that backs the platform-default review model. */
@Injectable()
export class AzureOpenAiClientService {
  private readonly endpoint: string | null;
  private readonly apiKey: string | null;
  private readonly deployment: string | null;
  private readonly apiVersion: string;

  /**
   * Reads the Azure OpenAI settings from the validated environment.
   * @param env The validated server configuration.
   */
  constructor(@Inject(ENV) env: Env) {
    this.endpoint = env.AZURE_OPENAI_ENDPOINT?.replace(/\/+$/, '') ?? null;
    this.apiKey = env.AZURE_OPENAI_API_KEY ?? null;
    this.deployment = env.AZURE_OPENAI_DEPLOYMENT ?? null;
    this.apiVersion = env.AZURE_OPENAI_API_VERSION;
  }

  /**
   * Whether endpoint, key and deployment are all set.
   * @returns True when Azure OpenAI can be called.
   */
  get isConfigured(): boolean {
    return Boolean(this.endpoint && this.apiKey && this.deployment);
  }

  /**
   * Analyzes a piece of note text for the requested review categories.
   * @param input The note's rolling summary, earlier content, earlier findings, the text to review, and the categories to check.
   * @returns The structured findings plus token usage for metering.
   * @throws When the request fails, times out, is refused, or returns invalid output.
   */
  review(input: ReviewPromptInput): Promise<LlmCallResult<ReviewOutput>> {
    return this.call('review_output', reviewOutputSchema, buildReviewUserMessageParts(input));
  }

  /**
   * Answers a free-form question about a selected piece of note text.
   * @param input The note's rolling summary, earlier content, the selected text, and the question.
   * @returns The answer bullets plus token usage for metering.
   * @throws When the request fails, times out, is refused, or returns invalid output.
   */
  ask(input: AskPromptInput): Promise<LlmCallResult<AskOutput>> {
    return this.call('ask_output', askOutputSchema, buildAskUserMessageParts(input));
  }

  /**
   * Sends one chat completion constrained to a strict JSON schema derived from the zod schema.
   * @param schemaName The name Azure records for the response schema.
   * @param schema The zod schema the output must satisfy.
   * @param parts The prompt parts to send as the user message.
   * @returns The validated output, token usage and the model Azure reports.
   * @throws When the request fails, times out, is refused, or returns invalid output.
   */
  private async call<T>(
    schemaName: string,
    schema: ZodType<T>,
    parts: ReviewPromptParts,
  ): Promise<LlmCallResult<T>> {
    const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema, { io: 'output' });

    const response = await fetch(
      `${this.endpoint}/openai/deployments/${this.deployment}/chat/completions?api-version=${this.apiVersion}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-key': this.apiKey ?? '' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          messages: [
            { role: 'system', content: buildReviewSystemPrompt() },
            { role: 'user', content: joinPromptParts(parts) },
          ],
          max_completion_tokens: MAX_COMPLETION_TOKENS,
          response_format: {
            type: 'json_schema',
            json_schema: { name: schemaName, strict: true, schema: jsonSchema },
          },
        }),
      },
    );

    if (!response.ok) throw new Error(`Azure OpenAI responded with ${response.status}`);

    const data = (await response.json()) as ChatCompletionResponse;
    const message = data.choices?.[0]?.message;
    if (message?.refusal) throw new Error('Azure OpenAI refused the request');
    if (!message?.content) throw new Error('Azure OpenAI returned an empty response');

    return {
      output: schema.parse(JSON.parse(message.content)),
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
      model: data.model ?? this.deployment ?? '',
    };
  }
}
