import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

export interface EncryptedApiKey {
  cipher: string;
  iv: string;
  tag: string;
  last4: string;
}

/**
 * Encrypts a BYO provider API key for storage.
 * @param key The user's plaintext API key.
 * @param encryptionKey The server's base64 AES-256 key (BYO_ENCRYPTION_KEY).
 * @returns The ciphertext, IV and auth tag (each base64), plus the key's last 4 characters.
 */
export function encryptApiKey(key: string, encryptionKey: string): EncryptedApiKey {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, Buffer.from(encryptionKey, 'base64'), iv);
  const cipherText = Buffer.concat([cipher.update(key, 'utf8'), cipher.final()]);

  return {
    cipher: cipherText.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    last4: key.slice(-4),
  };
}

/**
 * Decrypts a stored BYO provider API key.
 * @param encrypted The stored ciphertext, IV and auth tag (each base64).
 * @param encryptionKey The server's base64 AES-256 key (BYO_ENCRYPTION_KEY).
 * @returns The plaintext API key.
 * @throws Error when the key, IV or tag don't authenticate (wrong key, or tampered data).
 */
export function decryptApiKey(
  encrypted: { cipher: string; iv: string; tag: string },
  encryptionKey: string,
): string {
  const decipher = createDecipheriv(
    ALGORITHM,
    Buffer.from(encryptionKey, 'base64'),
    Buffer.from(encrypted.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(encrypted.tag, 'base64'));

  const plainText = Buffer.concat([
    decipher.update(Buffer.from(encrypted.cipher, 'base64')),
    decipher.final(),
  ]);

  return plainText.toString('utf8');
}
