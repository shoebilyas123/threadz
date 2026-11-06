import {
  type AskOutput,
  type ReviewOutput,
  type ReviewType,
  askOutputSchema,
  buildAskUserMessage,
  buildReviewSystemPrompt,
  buildReviewUserMessage,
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
   * Analyzes a piece of note text for the requested review categories.
   * @param input The note's rolling summary, the text to review, and which categories to check.
   * @returns The structured findings plus token usage for metering.
   */
  async review(input: {
    noteSummary: string | null;
    text: string;
    types: ReviewType[];
  }): Promise<LlmCallResult<ReviewOutput>> {
    const client = this.requireClient();

    return this.runRequest(async () => {
      const response = await client.messages.parse({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: [
          { type: 'text', text: buildReviewSystemPrompt(), cache_control: { type: 'ephemeral' } },
        ],
        messages: [{ role: 'user', content: buildReviewUserMessage(input) }],
        output_config: { format: zodOutputFormat(reviewOutputSchema), effort: 'low' },
      });

      if (!response.parsed_output) {
        throw new ReviewUnavailableException('The review service returned an unreadable response');
      }

      return {
        output: response.parsed_output,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        model: MODEL,
      };
    });
  }

  /**
   * Answers a free-form question about a selected piece of note text.
   * @param input The note's rolling summary, the selected text, and the question asked about it.
   * @returns The answer bullets plus token usage for metering.
   */
  async ask(input: {
    noteSummary: string | null;
    text: string;
    question: string;
  }): Promise<LlmCallResult<AskOutput>> {
    const client = this.requireClient();

    return this.runRequest(async () => {
      const response = await client.messages.parse({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: [
          { type: 'text', text: buildReviewSystemPrompt(), cache_control: { type: 'ephemeral' } },
        ],
        messages: [{ role: 'user', content: buildAskUserMessage(input) }],
        output_config: { format: zodOutputFormat(askOutputSchema), effort: 'low' },
      });

      if (!response.parsed_output) {
        throw new ReviewUnavailableException('The review service returned an unreadable response');
      }

      return {
        output: response.parsed_output,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        model: MODEL,
      };
    });
  }
}
