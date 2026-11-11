import {
  type AskOutput,
  type AskPromptInput,
  type ReviewOutput,
  type ReviewPromptInput,
  askOutputSchema,
  buildAskUserMessageParts,
  buildReviewSystemPrompt,
  buildReviewUserMessageParts,
  reviewOutputSchema,
} from '@brainstormer/shared';
import Anthropic, {
  APIConnectionError,
  APIError,
  BadRequestError,
  InternalServerError,
  RateLimitError,
} from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { ReviewNotConfiguredException, ReviewUnavailableException } from './llm.errors.js';
import { toContentBlocks } from './prompt-blocks.js';

const MODEL = 'claude-haiku-5-5';
const MAX_TOKENS = 2048;

export interface LlmCallResult<T> {
  output: T;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly client: Anthropic | null;

  constructor(@Inject(ENV) env: Env) {
    this.client = env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }) : null;
  }

  private requireClient(): Anthropic {
    if (!this.client) throw new ReviewNotConfiguredException();
    return this.client;
  }

  /**
   * Runs an Anthropic request, translating its typed SDK errors into a single
   * user-safe "try again" response instead of leaking provider details.
   * @param run The request to execute.
   * @returns Whatever `run` resolves to.
   * @throws ReviewUnavailableException for any request or provider failure.
   */
  private async runRequest<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof ReviewUnavailableException) throw error;

      if (error instanceof BadRequestError) {
        this.logger.error(`Anthropic rejected the request: ${error.message}`);
      } else if (
        error instanceof RateLimitError ||
        error instanceof InternalServerError ||
        error instanceof APIConnectionError
      ) {
        this.logger.warn(`Anthropic call failed (retryable): ${error.message}`);
      } else if (error instanceof APIError) {
        this.logger.error(`Anthropic call failed: ${error.message}`);
      } else {
        throw error;
      }

      throw new ReviewUnavailableException();
    }
  }

  /**
   * Wraps a parsed output with its token usage. Cached prompt tokens are counted in the input
   * total, since the API reports them separately from `input_tokens`.
   * @param output The parsed model output.
   * @param usage The token usage the API returned for the call.
   * @returns The output with input and output token counts.
   */
  private toCallResult<T>(output: T, usage: Anthropic.Messages.Usage): LlmCallResult<T> {
    const cacheWrite = usage.cache_creation_input_tokens ?? 0;
    const cacheRead = usage.cache_read_input_tokens ?? 0;
    this.logger.debug(
      `tokens: input=${usage.input_tokens} cacheWrite=${cacheWrite} cacheRead=${cacheRead} output=${usage.output_tokens}`,
    );

    return {
      output,
      inputTokens: usage.input_tokens + cacheWrite + cacheRead,
      outputTokens: usage.output_tokens,
      model: MODEL,
    };
  }

  /**
   * Analyzes a piece of note text for the requested review categories.
   * @param input The note's rolling summary, earlier note content, earlier findings, the text to review, and which categories to check.
   * @returns The structured findings plus token usage for metering.
   */
  async review(input: ReviewPromptInput): Promise<LlmCallResult<ReviewOutput>> {
    const client = this.requireClient();

    return this.runRequest(async () => {
      const response = await client.messages.parse({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: [
          { type: 'text', text: buildReviewSystemPrompt(), cache_control: { type: 'ephemeral' } },
        ],
        messages: [{ role: 'user', content: toContentBlocks(buildReviewUserMessageParts(input)) }],
        output_config: { format: zodOutputFormat(reviewOutputSchema), effort: 'low' },
      });

      if (!response.parsed_output) {
        throw new ReviewUnavailableException('The review service returned an unreadable response');
      }

      return this.toCallResult(response.parsed_output, response.usage);
    });
  }

  /**
   * Answers a free-form question about a selected piece of note text.
   * @param input The note's rolling summary, earlier note content, the selected text, and the question asked about it.
   * @returns The answer bullets plus token usage for metering.
   */
  async ask(input: AskPromptInput): Promise<LlmCallResult<AskOutput>> {
    const client = this.requireClient();

    return this.runRequest(async () => {
      const response = await client.messages.parse({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: [
          { type: 'text', text: buildReviewSystemPrompt(), cache_control: { type: 'ephemeral' } },
        ],
        messages: [{ role: 'user', content: toContentBlocks(buildAskUserMessageParts(input)) }],
        output_config: { format: zodOutputFormat(askOutputSchema), effort: 'low' },
      });

      if (!response.parsed_output) {
        throw new ReviewUnavailableException('The review service returned an unreadable response');
      }

      return this.toCallResult(response.parsed_output, response.usage);
    });
  }
}
