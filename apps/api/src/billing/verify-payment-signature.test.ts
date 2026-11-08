import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyPaymentSignature } from './verify-payment-signature.js';

const secret = 'rzp_test_secret';

function sign(paymentId: string, subscriptionId: string, withSecret = secret): string {
  return createHmac('sha256', withSecret).update(`${paymentId}|${subscriptionId}`).digest('hex');
}

describe('verifyPaymentSignature', () => {
  it('accepts a correctly signed payment/subscription pair', () => {
    const signature = sign('pay_123', 'sub_123');
    expect(verifyPaymentSignature('pay_123', 'sub_123', signature, secret)).toBe(true);
  });

  it('rejects a tampered payment id', () => {
    const signature = sign('pay_123', 'sub_123');
    expect(verifyPaymentSignature('pay_999', 'sub_123', signature, secret)).toBe(false);
  });

  it('rejects a tampered subscription id', () => {
    const signature = sign('pay_123', 'sub_123');
    expect(verifyPaymentSignature('pay_123', 'sub_999', signature, secret)).toBe(false);
  });

  it('rejects a signature computed with the wrong secret', () => {
    const signature = sign('pay_123', 'sub_123', 'other-secret');
    expect(verifyPaymentSignature('pay_123', 'sub_123', signature, secret)).toBe(false);
  });

  it('rejects a malformed signature without throwing', () => {
    expect(verifyPaymentSignature('pay_123', 'sub_123', 'not-a-valid-signature', secret)).toBe(
      false,
    );
  });
});
