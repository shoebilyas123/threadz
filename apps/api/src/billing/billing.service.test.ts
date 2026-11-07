import { createHmac } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BillingNotConfiguredException } from './billing.errors.js';
import { BillingService } from './billing.service.js';
import { cancelRazorpaySubscription, createRazorpaySubscription } from './razorpay-client.js';

vi.mock('./razorpay-client.js', () => ({
  createRazorpaySubscription: vi.fn<() => unknown>(),
  cancelRazorpaySubscription: vi.fn<() => unknown>(),
}));

const prisma = {
  subscription: {
    findUnique: vi.fn<() => unknown>(),
    upsert: vi.fn<() => unknown>(),
    updateMany: vi.fn<() => unknown>(),
  },
};

const env: Partial<Env> = {
  RAZORPAY_KEY_ID: 'rzp_test_key',
  RAZORPAY_KEY_SECRET: 'rzp_test_secret',
  RAZORPAY_WEBHOOK_SECRET: 'whsec_test',
  RAZORPAY_PLAN_INR_MONTHLY: 'plan_inr_monthly',
  RAZORPAY_PLAN_INR_YEARLY: 'plan_inr_yearly',
  RAZORPAY_PLAN_USD_MONTHLY: 'plan_usd_monthly',
  RAZORPAY_PLAN_USD_YEARLY: 'plan_usd_yearly',
};

const USER = 'user-1';

async function buildService(envOverride: Partial<Env> = env): Promise<BillingService> {
  const moduleRef = await Test.createTestingModule({
    providers: [BillingService],
  })
    .useMocker((token) => {
      if (token === PrismaService) return prisma;
      if (token === ENV) return envOverride;
      return undefined;
    })
    .compile();
  return moduleRef.get(BillingService);
}

function webhookBody(event: string, entity: Record<string, unknown>): Buffer {
  return Buffer.from(JSON.stringify({ event, payload: { subscription: { entity } } }));
}

function signatureFor(body: Buffer): string {
  return createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET as string)
    .update(body)
    .digest('hex');
}

beforeEach(() => {
  prisma.subscription.findUnique.mockReset();
  prisma.subscription.upsert.mockReset();
  prisma.subscription.updateMany.mockReset();
  vi.mocked(createRazorpaySubscription).mockReset();
  vi.mocked(cancelRazorpaySubscription).mockReset();
});

describe('BillingService.createSubscription', () => {
  it('creates a Razorpay subscription and upserts a CREATED row', async () => {
    vi.mocked(createRazorpaySubscription).mockResolvedValue({
      id: 'sub_123',
      status: 'created',
      current_start: null,
      current_end: null,
    });

    const service = await buildService();
    const result = await service.createSubscription(USER, { interval: 'MONTHLY', currency: 'INR' });

    expect(createRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      { planId: 'plan_inr_monthly', totalCount: 120 },
    );
    expect(prisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: USER },
        create: expect.objectContaining({ razorpaySubscriptionId: 'sub_123', status: 'CREATED' }),
      }),
    );
    expect(result).toEqual({ subscriptionId: 'sub_123', keyId: 'rzp_test_key' });
  });

  it('throws when Razorpay credentials are not configured', async () => {
    const service = await buildService({});
    await expect(
      service.createSubscription(USER, { interval: 'MONTHLY', currency: 'INR' }),
    ).rejects.toThrow(BillingNotConfiguredException);
  });
});

describe('BillingService.cancelSubscription', () => {
  it("cancels the user's Razorpay subscription", async () => {
    prisma.subscription.findUnique.mockResolvedValue({ razorpaySubscriptionId: 'sub_123' });

    const service = await buildService();
    await service.cancelSubscription(USER);

    expect(cancelRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      'sub_123',
    );
  });

  it('throws when the user has no subscription', async () => {
    prisma.subscription.findUnique.mockResolvedValue(null);

    const service = await buildService();
    await expect(service.cancelSubscription(USER)).rejects.toThrow(NotFoundException);
  });
});

describe('BillingService.handleWebhookEvent', () => {
  it('updates the matching subscription on a valid, signed event', async () => {
    const body = webhookBody('subscription.activated', {
      id: 'sub_123',
      status: 'active',
      current_start: 1700000000,
      current_end: 1702592000,
    });

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.subscription.updateMany).toHaveBeenCalledWith({
      where: { razorpaySubscriptionId: 'sub_123' },
      data: {
        status: 'ACTIVE',
        currentPeriodStart: new Date(1700000000 * 1000),
        currentPeriodEnd: new Date(1702592000 * 1000),
      },
    });
  });

  it('ignores an event with an invalid signature', async () => {
    const body = webhookBody('subscription.activated', { id: 'sub_123', status: 'active' });

    const service = await buildService();
    await service.handleWebhookEvent(body, 'not-the-right-signature');

    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
  });

  it('ignores a non-subscription event', async () => {
    const body = webhookBody('payment.captured', { id: 'pay_123', status: 'captured' });

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
  });
});
