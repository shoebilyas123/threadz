import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verifies Razorpay's subscription-payment signature: HMAC-SHA256 of
 * `<paymentId>|<subscriptionId>` using the account's key secret. Distinct from
 * the webhook signature (verify-webhook-signature.ts), which is HMAC-SHA256 over
 * the raw webhook body using a separate webhook secret.
 * @param paymentId The `razorpay_payment_id` from Checkout's handler callback.
 * @param subscriptionId The `razorpay_subscription_id` from Checkout's handler callback.
 * @param signature The `razorpay_signature` from Checkout's handler callback.
 * @param keySecret The account's Razorpay key secret (`RAZORPAY_KEY_SECRET`).
 * @returns Whether the signature is valid.
 */
export function verifyPaymentSignature(
  paymentId: string,
  subscriptionId: string,
  signature: string,
  keySecret: string,
): boolean {
  const expected = createHmac('sha256', keySecret)
    .update(`${paymentId}|${subscriptionId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const signatureBuf = Buffer.from(signature, 'utf8');
  return expectedBuf.length === signatureBuf.length && timingSafeEqual(expectedBuf, signatureBuf);
}
