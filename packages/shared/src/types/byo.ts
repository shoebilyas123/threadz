import type { BYO_PROVIDER_TYPES } from '../constants/byo.js';

export type ByoProviderType = (typeof BYO_PROVIDER_TYPES)[number];

/** The user's BYO LLM config as the API returns it - the key itself is never sent back. */
export interface ByoLlmConfig {
  enabled: boolean;
  providerType: ByoProviderType;
  baseUrl: string;
  model: string;
  apiKeyLast4: string | null;
}
