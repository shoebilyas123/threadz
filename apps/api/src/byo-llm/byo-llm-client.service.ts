import {
  type AskOutput,
  type ByoProviderType,
  type ReviewOutput,
  type ReviewType,
  askOutputSchema,
  buildAskUserMessage,
  buildReviewSystemPrompt,
  buildReviewUserMessage,
  reviewOutputSchema,
} from '@brainstormer/shared';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { Injectable, Logger } from '@nestjs/common';
import type { ZodType } from 'zod';
import { ByoUnavailableException } from './byo-llm.errors.js';

const MAX_TOKENS = 2048;

export interface ByoCallConfig {
  providerType: ByoProviderType;
  baseUrl: string;
  model: string;
  apiKey: string;
}

/** Calls a user-configured cloud BYO provider (Anthropic-compatible or OpenAI-compatible). */
@Injectable()
export class ByoLlmClientService {
  private readonly logger = new Logger(ByoLlmClientService.name);

  async review(
    config: ByoCallConfig,
    input: { noteSummary: string | null; text: string; types: ReviewType[] },
  ): Promise<ReviewOutput> {
    return this.call(config, reviewOutputSchema, buildReviewUserMessage(input));
  }

  async ask(
    config: ByoCallConfig,
    input: { noteSummary: string | null; text: string; question: string },
  ): Promise<AskOutput> {
    return this.call(config, askOutputSchema, buildAskUserMessage(input));
  }

  private async call<T>(
    config: ByoCallConfig,
    schema: ZodType<T>,
    userMessage: string,
  ): Promise<T> {
    try {
      return config.providerType === 'ANTHROPIC'
        ? await this.callAnthropic(config, schema, userMessage)
        : await this.callOpenAiCompatible(config, schema, userMessage);
    } catch (error) {
      if (error instanceof ByoUnavailableException) throw error;
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`BYO call failed: ${message}`);
      throw new ByoUnavailableException();
    }
  }

  private async callAnthropic<T>(
    config: ByoCallConfig,
    schema: ZodType<T>,
    userMessage: string,
  ): Promise<T> {
    const client = new Anthropic({ apiKey: config.apiKey, baseURL: config.baseUrl });
    const response = await client.messages.parse({
      model: config.model,
      max_tokens: MAX_TOKENS,
      system: [{ type: 'text', text: buildReviewSystemPrompt() }],
      messages: [{ role: 'user', content: userMessage }],
      output_config: { format: zodOutputFormat(schema), effort: 'low' },
    });

    if (!response.parsed_output) {
      throw new ByoUnavailableException('The provider returned an unreadable response');
    }
    return response.parsed_output;
  }

  private async callOpenAiCompatible<T>(
    config: ByoCallConfig,
    schema: ZodType<T>,
    userMessage: string,
  ): Promise<T> {
    const systemMessage = `${buildReviewSystemPrompt()}\n\nRespond with a single JSON object matching the expected shape, and nothing else.`;
    const messages = [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage },
    ];

    const first = this.parseJson(await this.chatCompletion(config, { messages }));
    const firstResult = schema.safeParse(first);
    if (firstResult.success) return firstResult.data;

    const retryMessages = [
      ...messages,
      { role: 'assistant', content: JSON.stringify(first) },
      {
        role: 'user',
        content:
          'That response did not match the required JSON shape. Reply again with only the corrected JSON object.',
      },
    ];
    const retry = this.parseJson(await this.chatCompletion(config, { messages: retryMessages }));
    const retryResult = schema.safeParse(retry);
    if (!retryResult.success) {
      throw new ByoUnavailableException('The provider returned an invalid response');
    }
    return retryResult.data;
  }

  private async chatCompletion(
    config: ByoCallConfig,
    body: { messages: { role: string; content: string }[] },
  ): Promise<string> {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        response_format: { type: 'json_object' },
        ...body,
      }),
    });

    if (!response.ok) {
      throw new ByoUnavailableException(`The provider responded with ${response.status}`);
    }

    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new ByoUnavailableException('The provider returned an empty response');
    return content;
  }

  private parseJson(content: string): unknown {
    try {
      return JSON.parse(content) as unknown;
    } catch {
      return null;
    }
  }
}
