import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const secret = 'x'.repeat(32);

const valid = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  OTP_PEPPER: secret,
  AZURE_STORAGE_CONNECTION_STRING: 'UseDevelopmentStorage=true',
};

describe('loadEnv', () => {
  it('applies defaults for optional variables', () => {
    const env = loadEnv(valid);
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.THROTTLE_LIMIT).toBe(120);
    expect(env.WEB_ORIGIN).toBe('http://localhost:5173');
    expect(env.AZURE_STORAGE_CONTAINER).toBe('brainstormer');
  });

  it('coerces numeric variables from strings', () => {
    expect(loadEnv({ ...valid, PORT: '4000' }).PORT).toBe(4000);
  });

  it('turns COOKIE_SECURE into a boolean', () => {
    expect(loadEnv(valid).COOKIE_SECURE).toBe(false);
    expect(loadEnv({ ...valid, COOKIE_SECURE: 'true' }).COOKIE_SECURE).toBe(true);
  });

  it('names every missing or malformed variable', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ ...valid, PORT: 'nope' })).toThrow(/PORT/);
    expect(() => loadEnv({ ...valid, DATABASE_URL: 'mysql://localhost/db' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('rejects short signing secrets', () => {
    expect(() => loadEnv({ ...valid, JWT_ACCESS_SECRET: 'tooshort' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => loadEnv({ ...valid, OTP_PEPPER: '' })).toThrow(/OTP_PEPPER/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('refuses to start in production on a placeholder secret', () => {
    const placeholder = 'dev-insecure-placeholder-access-secret';
    expect(() =>
      loadEnv({ ...valid, NODE_ENV: 'production', JWT_ACCESS_SECRET: placeholder }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('allows the placeholder outside production', () => {
    const placeholder = 'dev-insecure-placeholder-access-secret';
    expect(() => loadEnv({ ...valid, JWT_ACCESS_SECRET: placeholder })).not.toThrow();
  });

  it('leaves optional integrations unset', () => {
    const env = loadEnv(valid);
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.BYO_ENCRYPTION_KEY).toBeUndefined();
  });

  describe('Azure OpenAI', () => {
    const azure = {
      AZURE_OPENAI_ENDPOINT: 'https://threadz.openai.azure.com',
      AZURE_OPENAI_API_KEY: 'key',
      AZURE_OPENAI_DEPLOYMENT: 'review',
    };

    it('is unset by default and defaults the api version', () => {
      const env = loadEnv(valid);
      expect(env.AZURE_OPENAI_ENDPOINT).toBeUndefined();
      expect(env.AZURE_OPENAI_API_VERSION).toBe('2024-10-21');
    });

    it('accepts endpoint, key and deployment together', () => {
      const env = loadEnv({ ...valid, ...azure, AZURE_OPENAI_API_VERSION: '2025-01-01' });
      expect(env.AZURE_OPENAI_DEPLOYMENT).toBe('review');
      expect(env.AZURE_OPENAI_API_VERSION).toBe('2025-01-01');
    });

    it('treats empty strings, as docker compose passes unset vars, as unset', () => {
      const env = loadEnv({
        ...valid,
        AZURE_OPENAI_ENDPOINT: '',
        AZURE_OPENAI_API_KEY: '',
        AZURE_OPENAI_DEPLOYMENT: '',
        AZURE_OPENAI_API_VERSION: '',
      });
      expect(env.AZURE_OPENAI_ENDPOINT).toBeUndefined();
      expect(env.AZURE_OPENAI_API_VERSION).toBe('2024-10-21');
    });

    it('rejects a partial configuration, naming the missing variables', () => {
      expect(() => loadEnv({ ...valid, AZURE_OPENAI_API_KEY: 'key' })).toThrow(
        /AZURE_OPENAI_ENDPOINT[\s\S]*AZURE_OPENAI_DEPLOYMENT/,
      );
    });

    it('rejects a malformed endpoint', () => {
      expect(() => loadEnv({ ...valid, ...azure, AZURE_OPENAI_ENDPOINT: 'nope' })).toThrow(
        /AZURE_OPENAI_ENDPOINT/,
      );
    });
  });

  it('disables BYO unless BYO_ENABLED is true', () => {
    expect(loadEnv(valid).BYO_ENABLED).toBe(false);
    expect(loadEnv({ ...valid, BYO_ENABLED: 'true' }).BYO_ENABLED).toBe(true);
  });

  it('accepts a base64 32-byte BYO_ENCRYPTION_KEY and rejects a malformed one', () => {
    const key = Buffer.alloc(32, 7).toString('base64');
    expect(loadEnv({ ...valid, BYO_ENCRYPTION_KEY: key }).BYO_ENCRYPTION_KEY).toBe(key);
    expect(() => loadEnv({ ...valid, BYO_ENCRYPTION_KEY: 'not-base64!!' })).toThrow(
      /BYO_ENCRYPTION_KEY/,
    );
    expect(() =>
      loadEnv({ ...valid, BYO_ENCRYPTION_KEY: Buffer.alloc(16).toString('base64') }),
    ).toThrow(/BYO_ENCRYPTION_KEY/);
  });

  it('treats an empty BYO_ENCRYPTION_KEY as unset, matching how compose passes unset vars', () => {
    expect(loadEnv({ ...valid, BYO_ENCRYPTION_KEY: '' }).BYO_ENCRYPTION_KEY).toBeUndefined();
  });
});
