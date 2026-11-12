export interface LlmCallResult<T> {
  output: T;
  inputTokens: number;
  outputTokens: number;
  model: string;
}
