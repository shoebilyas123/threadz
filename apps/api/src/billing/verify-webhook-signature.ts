import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verifies a Razorpay webhook's HMAC-SHA256 signature against the raw request body.
 * @param rawBody The exact bytes Razorpay sent - a re-serialized JSON body won't reproduce it.
 * @param signature The `X-Razorpay-Signature` header value.
 * @param secret The webhook secret configured in the Razorpay dashboard.
 * @returns Whether the signature is valid.
 */
export function verifyWebhookSignature(
  rawBody: Buffer,
  signature: string,
  secret: string,
): boolean {
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const signatureBuf = Buffer.from(signature, 'utf8');
  return expectedBuf.length === signatureBuf.length && timingSafeEqual(expectedBuf, signatureBuf);
}
