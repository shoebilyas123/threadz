import { APP_NAME } from '@brainstormer/shared';
import { z } from 'zod';

/**
 * Treats an empty string as unset, since docker compose passes unset variables as ''.
 * @param value The raw environment value.
 * @returns Undefined for '', otherwise the value unchanged.
 */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const AZURE_OPENAI_REQUIRED_KEYS = [
  'AZURE_OPENAI_ENDPOINT',
  'AZURE_OPENAI_API_KEY',
  'AZURE_OPENAI_DEPLOYMENT',
] as const;

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),

    WEB_ORIGIN: z.url().default('http://localhost:5173'),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    OTP_PEPPER: z.string().min(32),

    GOOGLE_CLIENT_ID: z.string().optional(),

    RESEND_API_KEY: z.string().optional(),
    RESEND_FROM: z.string().default(`${APP_NAME} <hello@threadz.app>`),
    CONTACT_NOTIFY_EMAIL: z.email().default('contact@threadz.app'),

    AZURE_STORAGE_CONNECTION_STRING: z.string().min(1),
    AZURE_STORAGE_CONTAINER: z.string().min(1).default('brainstormer'),
    AZURE_BLOB_PUBLIC_URL: z.url().optional(),

    AZURE_OPENAI_ENDPOINT: z.preprocess(emptyToUndefined, z.url().optional()),
    AZURE_OPENAI_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
    AZURE_OPENAI_DEPLOYMENT: z.preprocess(emptyToUndefined, z.string().optional()),
    AZURE_OPENAI_API_VERSION: z.preprocess(emptyToUndefined, z.string().default('2024-10-21')),

    // Unset locally disables built-in reviews with a clear 503, rather than failing to boot.
    ANTHROPIC_API_KEY: z.string().optional(),

    // BYO LLM is temporarily disabled unless this is 'true'.
    BYO_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),

    // Base64 32-byte key (`openssl rand -base64 32`) for AES-256-GCM. Unset disables BYO LLM
    // with a clear 503, rather than failing to boot.
    BYO_ENCRYPTION_KEY: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .refine((value) => Buffer.from(value, 'base64').length === 32, {
          message: 'BYO_ENCRYPTION_KEY must decode to exactly 32 bytes of base64',
        })
        .optional(),
    ),

    // Unset locally disables billing with a clear 503, rather than failing to boot.
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    RAZORPAY_PLAN_INR_MONTHLY: z.string().optional(),
    RAZORPAY_PLAN_INR_YEARLY: z.string().optional(),
    RAZORPAY_PLAN_USD_MONTHLY: z.string().optional(),
    RAZORPAY_PLAN_USD_YEARLY: z.string().optional(),
    BILLING_FALLBACK_COUNTRY: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    const set = AZURE_OPENAI_REQUIRED_KEYS.filter((key) => env[key] !== undefined);
    if (set.length === 0 || set.length === AZURE_OPENAI_REQUIRED_KEYS.length) return;

    for (const key of AZURE_OPENAI_REQUIRED_KEYS) {
      if (env[key] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} is required when any other AZURE_OPENAI_* variable is set`,
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;
