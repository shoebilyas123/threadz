import { api } from '@/globals';
import type { ByoLlmConfig } from '@brainstormer/shared';

export const byoConfigKey = ['byo-llm'] as const;

export function fetchByoConfig(): Promise<ByoLlmConfig | null> {
  return api.apiRequest<ByoLlmConfig | null>('/byo-llm');
}

export interface PutByoConfigInput {
  enabled: boolean;
  providerType: ByoLlmConfig['providerType'];
  baseUrl: string;
  model: string;
  apiKey?: string;
}

export function putByoConfig(input: PutByoConfigInput): Promise<ByoLlmConfig> {
  return api.apiJson<ByoLlmConfig>('/byo-llm', 'PUT', input);
}

export function deleteByoConfig(): Promise<void> {
  return api.apiRequest<void>('/byo-llm', { method: 'DELETE' });
}

export interface TestByoConfigResult {
  ok: boolean;
  message?: string;
}

export function testByoConfig(input: PutByoConfigInput): Promise<TestByoConfigResult> {
  return api.apiJson<TestByoConfigResult>('/byo-llm/test', 'POST', input);
}
