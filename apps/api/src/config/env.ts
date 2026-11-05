import { type Env, envSchema } from './env.schema.js';

export const ENV = Symbol('ENV');

/**
 * Parses and validates the process environment.
 * @param source Raw environment variables.
 * @returns The validated, frozen configuration.
 * @throws When a variable is missing or malformed, listing every problem.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment:\n${problems}`);
  }

  return Object.freeze(result.data);
}
