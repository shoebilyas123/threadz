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

// Duck-typed against zod's SafeParseReturnType so this file doesn't need zod as a direct
// dependency - apps/web only consumes schemas built in @brainstormer/shared, never zod itself.
interface SchemaLike<T> {
  safeParse: (data: unknown) => { success: true; data: T } | { success: false };
}

export interface LocalLlmConfig {
  providerType: ByoProviderType;
  baseUrl: string;
  model: string;
}

async function chatCompletion(
  config: LocalLlmConfig,
  messages: { role: string; content: string }[],
): Promise<string> {
  const response = await fetch(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model,
      response_format: { type: 'json_object' },
      messages,
    }),
  });

  if (!response.ok) {
    throw new Error(`Your local provider responded with ${response.status}`);
  }

  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Your local provider returned an empty response');
  return content;
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content) as unknown;
  } catch {
    return null;
  }
}

async function callLocal<T>(
  config: LocalLlmConfig,
  schema: SchemaLike<T>,
  userMessage: string,
): Promise<T> {
  if (config.providerType !== 'OPENAI_COMPATIBLE') {
    throw new Error(
      'Local endpoints only support an OpenAI-compatible API (e.g. Ollama, LM Studio)',
    );
  }

  const systemMessage = `${buildReviewSystemPrompt()}\n\nRespond with a single JSON object matching the expected shape, and nothing else.`;
  const messages = [
    { role: 'system', content: systemMessage },
    { role: 'user', content: userMessage },
  ];

  const firstContent = await chatCompletion(config, messages);
  const first = schema.safeParse(parseJson(firstContent));
  if (first.success) return first.data;

  const retryMessages = [
    ...messages,
    { role: 'assistant', content: firstContent },
    {
      role: 'user',
      content:
        'That response did not match the required JSON shape. Reply again with only the corrected JSON object.',
    },
  ];
  const retryContent = await chatCompletion(config, retryMessages);
  const retry = schema.safeParse(parseJson(retryContent));
  if (!retry.success) throw new Error('Your local provider returned an invalid response');
  return retry.data;
}

/** Calls a local BYO provider (from the browser) for a standard review. */
export function callLocalReview(
  config: LocalLlmConfig,
  input: { noteSummary: string | null; text: string; types: ReviewType[] },
): Promise<ReviewOutput> {
  return callLocal(config, reviewOutputSchema, buildReviewUserMessage(input));
}

/** Calls a local BYO provider (from the browser) for an Ask AI question. */
export function callLocalAsk(
  config: LocalLlmConfig,
  input: { noteSummary: string | null; text: string; question: string },
): Promise<AskOutput> {
  return callLocal(config, askOutputSchema, buildAskUserMessage(input));
}
