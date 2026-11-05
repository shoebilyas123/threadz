import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * Derives a stable, non-reversible fingerprint of a secret value.
 * @param secret Server-side pepper or signing key.
 * @param value The value to fingerprint.
 * @returns A hex digest safe to store.
 */
export function hashSecret(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

/**
 * Compares two hex digests without leaking timing information.
 * @param a First digest.
 * @param b Second digest.
 * @returns True when the digests match.
 */
export function digestsMatch(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Generates a numeric one-time code.
 * @param digits How many digits the code should have.
 * @returns A zero-padded code drawn from a cryptographic source.
 */
export function generateOtpCode(digits: number): string {
  const max = 10 ** digits;
  return String(randomInt(0, max)).padStart(digits, '0');
}

/**
 * Generates a high-entropy opaque token.
 * @returns A url-safe random string.
 */
export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}
