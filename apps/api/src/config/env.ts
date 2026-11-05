import { type Env, envSchema } from './env.schema.js';

export const ENV = Symbol('ENV');

const SECRET_KEYS = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'OTP_PEPPER'] as const;
const PLACEHOLDER_MARKER = 'dev-insecure-placeholder';

/**
 * Parses and validates the process environment.
 * @param source Raw environment variables.
 * @returns The validated, frozen configuration.
 * @throws When a variable is missing, malformed, or still a development placeholder in production.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment:\n${problems}`);
  }

  const env = result.data;

  if (env.NODE_ENV === 'production') {
    const placeholders = SECRET_KEYS.filter((key) => env[key].includes(PLACEHOLDER_MARKER));
    if (placeholders.length > 0) {
      throw new Error(
        `Refusing to start: ${placeholders.join(', ')} still hold the development placeholder. ` +
          'Generate real secrets with: openssl rand -base64 32',
      );
    }
  }

  return Object.freeze(env);
}
