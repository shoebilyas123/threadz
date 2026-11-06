import { describe, expect, it } from 'vitest';
import { decryptApiKey, encryptApiKey } from './byo-crypto.js';

const key = Buffer.alloc(32, 9).toString('base64');
const otherKey = Buffer.alloc(32, 3).toString('base64');

describe('byo-crypto', () => {
  it('round-trips a plaintext key', () => {
    const encrypted = encryptApiKey('sk-super-secret-value', key);
    expect(decryptApiKey(encrypted, key)).toBe('sk-super-secret-value');
  });

  it('captures the last 4 characters for display', () => {
    const encrypted = encryptApiKey('sk-abcd1234', key);
    expect(encrypted.last4).toBe('1234');
  });

  it('never stores the plaintext key in the cipher text', () => {
    const encrypted = encryptApiKey('sk-super-secret-value', key);
    expect(encrypted.cipher).not.toContain('sk-super-secret-value');
  });

  it('fails to decrypt with the wrong key', () => {
    const encrypted = encryptApiKey('sk-super-secret-value', key);
    expect(() => decryptApiKey(encrypted, otherKey)).toThrow(
      'Unsupported state or unable to authenticate data',
    );
  });

  it('fails to decrypt tampered ciphertext', () => {
    const encrypted = encryptApiKey('sk-super-secret-value', key);
    const tampered = { ...encrypted, cipher: Buffer.from('tampered-bytes!!').toString('base64') };
    expect(() => decryptApiKey(tampered, key)).toThrow(
      'Unsupported state or unable to authenticate data',
    );
  });
});
