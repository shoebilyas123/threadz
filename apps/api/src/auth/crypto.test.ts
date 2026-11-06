import { describe, expect, it } from 'vitest';
import { digestsMatch, generateOpaqueToken, generateOtpCode, hashSecret } from './crypto.js';

const pepper = 'p'.repeat(32);

describe('hashSecret', () => {
  it('is stable for the same input', () => {
    expect(hashSecret(pepper, 'a@b.com:123456')).toBe(hashSecret(pepper, 'a@b.com:123456'));
  });

  it('changes with the value and with the pepper', () => {
    expect(hashSecret(pepper, '123456')).not.toBe(hashSecret(pepper, '123457'));
    expect(hashSecret(pepper, '123456')).not.toBe(hashSecret('q'.repeat(32), '123456'));
  });

  it('does not contain the plaintext', () => {
    expect(hashSecret(pepper, '123456')).not.toContain('123456');
  });
});

describe('digestsMatch', () => {
  it('accepts identical digests and rejects others', () => {
    const digest = hashSecret(pepper, 'value');
    expect(digestsMatch(digest, digest)).toBe(true);
    expect(digestsMatch(digest, hashSecret(pepper, 'other'))).toBe(false);
  });

  it('rejects a digest of a different length instead of throwing', () => {
    expect(digestsMatch(hashSecret(pepper, 'value'), 'ab')).toBe(false);
  });
});

describe('generateOtpCode', () => {
  it('always has the requested number of digits', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(generateOtpCode(6)).toMatch(/^\d{6}$/);
    }
  });

  it('does not repeat itself in a short run', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateOtpCode(6)));
    expect(codes.size).toBeGreaterThan(40);
  });
});

describe('generateOpaqueToken', () => {
  it('is url-safe and unique', () => {
    const tokens = Array.from({ length: 50 }, () => generateOpaqueToken());
    for (const token of tokens) expect(token).toMatch(/^[\w-]+$/);
    expect(new Set(tokens).size).toBe(50);
  });
});
