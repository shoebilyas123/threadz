import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyWebhookSignature } from './verify-webhook-signature.js';

const secret = 'whsec_test_secret';

function sign(body: string, withSecret = secret): string {
  return createHmac('sha256', withSecret).update(body).digest('hex');
}

describe('verifyWebhookSignature', () => {
  it('accepts a correctly signed body', () => {
    const body = Buffer.from('{"event":"subscription.activated"}');
    expect(verifyWebhookSignature(body, sign(body.toString('utf8')), secret)).toBe(true);
  });

  it('rejects a signature computed with the wrong secret', () => {
    const body = Buffer.from('{"event":"subscription.activated"}');
    expect(verifyWebhookSignature(body, sign(body.toString('utf8'), 'other-secret'), secret)).toBe(
      false,
    );
  });

  it('rejects a body that was tampered with after signing', () => {
    const original = '{"event":"subscription.activated"}';
    const signature = sign(original);
    const tampered = Buffer.from('{"event":"subscription.cancelled"}');
    expect(verifyWebhookSignature(tampered, signature, secret)).toBe(false);
  });

  it('rejects a malformed signature without throwing', () => {
    const body = Buffer.from('{"event":"subscription.activated"}');
    expect(verifyWebhookSignature(body, 'not-a-valid-signature', secret)).toBe(false);
  });
});
