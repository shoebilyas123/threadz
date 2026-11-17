import { createHmac } from 'node:crypto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  BillingNotConfiguredException,
  CurrencyNotSupportedException,
  InvalidPaymentSignatureException,
  UnknownSubscriptionException,
} from './billing.errors.js';
import { BillingService } from './billing.service.js';
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  fetchRazorpayPayment,
  fetchRazorpaySubscription,
} from './razorpay-client.js';

vi.mock('./razorpay-client.js', () => ({
  createRazorpaySubscription: vi.fn<() => unknown>(),
  cancelRazorpaySubscription: vi.fn<() => unknown>(),
  fetchRazorpayPayment: vi.fn<() => unknown>(),
  fetchRazorpaySubscription: vi.fn<() => unknown>(),
}));

const prisma = {
  subscription: {
    findFirst: vi.fn<() => unknown>(),
    findMany: vi.fn<() => unknown>(),
    create: vi.fn<() => unknown>(),
    update: vi.fn<() => unknown>(),
    updateMany: vi.fn<() => unknown>(),
  },
  payment: {
    upsert: vi.fn<() => unknown>(),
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

function paymentWebhookBody(
  event: string,
  paymentEntity: Record<string, unknown>,
  subscriptionEntity?: Record<string, unknown>,
): Buffer {
  return Buffer.from(
    JSON.stringify({
      event,
      payload: {
        payment: { entity: paymentEntity },
        ...(subscriptionEntity ? { subscription: { entity: subscriptionEntity } } : {}),
      },
    }),
  );
}

function signatureFor(body: Buffer): string {
  return createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET as string)
    .update(body)
    .digest('hex');
}

function paymentSignatureFor(paymentId: string, subscriptionId: string): string {
  return createHmac('sha256', env.RAZORPAY_KEY_SECRET as string)
    .update(`${paymentId}|${subscriptionId}`)
    .digest('hex');
}

beforeEach(() => {
  prisma.subscription.findFirst.mockReset();
  prisma.subscription.findMany.mockReset();
  prisma.subscription.create.mockReset();
  prisma.subscription.update.mockReset();
  prisma.subscription.updateMany.mockReset();
  prisma.payment.upsert.mockReset();
  vi.mocked(createRazorpaySubscription).mockReset();
  vi.mocked(cancelRazorpaySubscription).mockReset();
  vi.mocked(fetchRazorpayPayment).mockReset();
  vi.mocked(fetchRazorpaySubscription).mockReset();
});

describe('BillingService.createSubscription', () => {
  it('creates a Razorpay subscription and a new CREATED row when none exists', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);
    vi.mocked(createRazorpaySubscription).mockResolvedValue({
      id: 'sub_123',
      status: 'created',
      current_start: null,
      current_end: null,
    });

    const service = await buildService();
    const result = await service.createSubscription(USER, { interval: 'MONTHLY', currency: 'INR' });

    expect(prisma.subscription.findFirst).toHaveBeenCalledWith({
      where: { userId: USER, status: { notIn: ['CANCELLED', 'COMPLETED', 'EXPIRED'] } },
      orderBy: { createdAt: 'desc' },
    });
    expect(createRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      { planId: 'plan_inr_monthly', totalCount: 120 },
    );
    expect(prisma.subscription.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: USER,
        razorpaySubscriptionId: 'sub_123',
        status: 'CREATED',
      }),
    });
    expect(result).toEqual({ subscriptionId: 'sub_123', keyId: 'rzp_test_key' });
  });

  it('throws a conflict when a non-terminal subscription already exists', async () => {
    prisma.subscription.findFirst.mockResolvedValue({ id: 'sub-row-1', status: 'ACTIVE' });

    const service = await buildService();
    await expect(
      service.createSubscription(USER, { interval: 'MONTHLY', currency: 'INR' }),
    ).rejects.toThrow(ConflictException);
    expect(createRazorpaySubscription).not.toHaveBeenCalled();
    expect(prisma.subscription.create).not.toHaveBeenCalled();
  });

  it('throws when Razorpay credentials are not configured', async () => {
    const service = await buildService({});
    await expect(
      service.createSubscription(USER, { interval: 'MONTHLY', currency: 'INR' }),
    ).rejects.toThrow(BillingNotConfiguredException);
  });

  it('maps USD to its own plan id', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);
    vi.mocked(createRazorpaySubscription).mockResolvedValue({
      id: 'sub_456',
      status: 'created',
      current_start: null,
      current_end: null,
    });

    const service = await buildService();
    await service.createSubscription(USER, { interval: 'MONTHLY', currency: 'USD' });

    expect(createRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      { planId: 'plan_usd_monthly', totalCount: 120 },
    );
  });

  it('throws when the currency has no plan configured for every interval', async () => {
    const service = await buildService({
      ...env,
      RAZORPAY_PLAN_USD_MONTHLY: undefined,
      RAZORPAY_PLAN_USD_YEARLY: undefined,
    });

    await expect(
      service.createSubscription(USER, { interval: 'MONTHLY', currency: 'USD' }),
    ).rejects.toThrow(CurrencyNotSupportedException);
    expect(createRazorpaySubscription).not.toHaveBeenCalled();
  });
});

describe('BillingService.getPricing', () => {
  it('returns the monthly/yearly prices for the given currency', async () => {
    const service = await buildService();

    expect(service.getPricing('INR')).toEqual({
      currency: 'INR',
      prices: { MONTHLY: 19900, YEARLY: 179900 },
      subscribable: true,
    });
    expect(service.getPricing('USD')).toEqual({
      currency: 'USD',
      prices: { MONTHLY: 500, YEARLY: 4800 },
      subscribable: true,
    });
  });

  it('marks a currency unsubscribable when any of its plan ids is missing', async () => {
    const service = await buildService({ ...env, RAZORPAY_PLAN_USD_YEARLY: undefined });

    expect(service.getPricing('USD').subscribable).toBe(false);
    expect(service.getPricing('INR').subscribable).toBe(true);
  });
});

describe('BillingService.cancelSubscription', () => {
  it("cancels the user's Razorpay subscription at cycle end and marks it locally", async () => {
    prisma.subscription.findFirst.mockResolvedValue({
      id: 'sub-row-1',
      razorpaySubscriptionId: 'sub_123',
      status: 'ACTIVE',
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    vi.mocked(cancelRazorpaySubscription).mockResolvedValue({
      id: 'sub_123',
      status: 'active',
      current_start: null,
      current_end: null,
    });

    const service = await buildService();
    await service.cancelSubscription(USER);

    expect(cancelRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      'sub_123',
      { cancelAtCycleEnd: true },
    );
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub-row-1' },
      data: expect.objectContaining({
        cancelledAt: expect.any(Date),
        status: 'ACTIVE',
        currentPeriodStart: new Date('2026-11-01'),
        currentPeriodEnd: new Date('2026-12-01'),
      }),
    });
  });

  it('throws when the user has no subscription', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);

    const service = await buildService();
    await expect(service.cancelSubscription(USER)).rejects.toThrow(NotFoundException);
  });
});

describe('BillingService.getHistory', () => {
  it('labels the newest non-terminal row as active', async () => {
    prisma.subscription.findMany.mockResolvedValue([
      {
        id: 'row-1',
        interval: 'MONTHLY',
        currency: 'INR',
        status: 'ACTIVE',
        cancelledAt: null,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        createdAt: new Date('2026-11-01'),
      },
    ]);

    const service = await buildService();
    const result = await service.getHistory(USER);

    expect(result[0]?.label).toBe('active');
  });

  it('labels the newest row as cancelled when cancelledAt is set but status is still non-terminal', async () => {
    prisma.subscription.findMany.mockResolvedValue([
      {
        id: 'row-1',
        interval: 'MONTHLY',
        currency: 'INR',
        status: 'ACTIVE',
        cancelledAt: new Date('2026-11-05'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        createdAt: new Date('2026-11-01'),
      },
    ]);

    const service = await buildService();
    const result = await service.getHistory(USER);

    expect(result[0]?.label).toBe('cancelled');
  });

  it('labels every row but the newest as past, even with a leftover cancelledAt', async () => {
    prisma.subscription.findMany.mockResolvedValue([
      {
        id: 'row-2',
        interval: 'MONTHLY',
        currency: 'INR',
        status: 'ACTIVE',
        cancelledAt: null,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        createdAt: new Date('2026-12-01'),
      },
      {
        id: 'row-1',
        interval: 'MONTHLY',
        currency: 'INR',
        status: 'CANCELLED',
        cancelledAt: new Date('2026-11-20'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        createdAt: new Date('2026-11-01'),
      },
    ]);

    const service = await buildService();
    const result = await service.getHistory(USER);

    expect(result[0]?.label).toBe('active');
    expect(result[1]?.label).toBe('past');
  });

  it('labels the newest row as past once its status is terminal, not cancelled', async () => {
    prisma.subscription.findMany.mockResolvedValue([
      {
        id: 'row-1',
        interval: 'MONTHLY',
        currency: 'INR',
        status: 'CANCELLED',
        cancelledAt: new Date('2026-11-05'),
        currentPeriodStart: null,
        currentPeriodEnd: null,
        createdAt: new Date('2026-11-01'),
      },
    ]);

    const service = await buildService();
    const result = await service.getHistory(USER);

    expect(result[0]?.label).toBe('past');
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

  it('ignores an unrecognized event', async () => {
    const body = webhookBody('refund.created', { id: 'rfnd_123', status: 'processed' });

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
    expect(prisma.payment.upsert).not.toHaveBeenCalled();
  });

  it('persists a payment.captured event, resolving the subscription and user', async () => {
    const paymentEntity = {
      id: 'pay_123',
      status: 'captured',
      amount: 50000,
      currency: 'INR',
      order_id: null,
      error_code: null,
      error_description: null,
    };
    const subscriptionEntity = { id: 'sub_123', status: 'active' };
    const body = paymentWebhookBody('payment.captured', paymentEntity, subscriptionEntity);
    prisma.subscription.findFirst.mockResolvedValue({ id: 'sub-row-1', userId: USER });

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.payment.upsert).toHaveBeenCalledWith({
      where: { razorpayPaymentId: 'pay_123' },
      create: expect.objectContaining({
        userId: USER,
        subscriptionId: 'sub-row-1',
        razorpayPaymentId: 'pay_123',
        razorpaySubscriptionId: 'sub_123',
        status: 'CAPTURED',
        amount: 50000,
        currency: 'INR',
      }),
      update: {},
    });
  });

  it('persists a payment.failed event with the error details', async () => {
    const paymentEntity = {
      id: 'pay_456',
      status: 'failed',
      amount: 50000,
      currency: 'INR',
      order_id: null,
      error_code: 'BAD_REQUEST_ERROR',
      error_description: 'Card declined',
    };
    const subscriptionEntity = { id: 'sub_123', status: 'active' };
    const body = paymentWebhookBody('payment.failed', paymentEntity, subscriptionEntity);
    prisma.subscription.findFirst.mockResolvedValue({ id: 'sub-row-1', userId: USER });

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.payment.upsert).toHaveBeenCalledWith({
      where: { razorpayPaymentId: 'pay_456' },
      create: expect.objectContaining({
        status: 'FAILED',
        errorCode: 'BAD_REQUEST_ERROR',
        errorDescription: 'Card declined',
      }),
      update: {},
    });
  });

  it('still persists a payment event with a null userId when no local subscription matches', async () => {
    const paymentEntity = {
      id: 'pay_789',
      status: 'captured',
      amount: 50000,
      currency: 'INR',
      order_id: null,
      error_code: null,
      error_description: null,
    };
    const subscriptionEntity = { id: 'sub_unknown', status: 'active' };
    const body = paymentWebhookBody('payment.captured', paymentEntity, subscriptionEntity);
    prisma.subscription.findFirst.mockResolvedValue(null);

    const service = await buildService();
    await service.handleWebhookEvent(body, signatureFor(body));

    expect(prisma.payment.upsert).toHaveBeenCalledWith({
      where: { razorpayPaymentId: 'pay_789' },
      create: expect.objectContaining({ userId: undefined, subscriptionId: undefined }),
      update: {},
    });
  });
});

describe('BillingService.confirmPayment', () => {
  it('verifies the signature, checks Razorpay, upserts a CAPTURED row, and syncs the subscription', async () => {
    const signature = paymentSignatureFor('pay_123', 'sub_123');
    prisma.subscription.findFirst.mockResolvedValue({ id: 'sub-row-1', userId: USER });
    vi.mocked(fetchRazorpayPayment).mockResolvedValue({
      id: 'pay_123',
      status: 'captured',
      amount: 50000,
      currency: 'INR',
      order_id: null,
      error_code: null,
      error_description: null,
    });
    vi.mocked(fetchRazorpaySubscription).mockResolvedValue({
      id: 'sub_123',
      status: 'active',
      current_start: 1700000000,
      current_end: 1702592000,
    });

    const service = await buildService();
    const result = await service.confirmPayment(USER, {
      razorpayPaymentId: 'pay_123',
      razorpaySubscriptionId: 'sub_123',
      razorpaySignature: signature,
    });

    expect(result).toEqual({ status: 'CAPTURED' });
    expect(prisma.payment.upsert).toHaveBeenCalledWith({
      where: { razorpayPaymentId: 'pay_123' },
      create: expect.objectContaining({
        userId: USER,
        subscriptionId: 'sub-row-1',
        status: 'CAPTURED',
        amount: 50000,
        currency: 'INR',
      }),
      update: {},
    });
    expect(fetchRazorpaySubscription).toHaveBeenCalledWith(
      { keyId: 'rzp_test_key', keySecret: 'rzp_test_secret' },
      'sub_123',
    );
    expect(prisma.subscription.updateMany).toHaveBeenCalledWith({
      where: { razorpaySubscriptionId: 'sub_123' },
      data: {
        status: 'ACTIVE',
        currentPeriodStart: new Date(1700000000 * 1000),
        currentPeriodEnd: new Date(1702592000 * 1000),
      },
    });
  });

  it('throws on an invalid signature and writes nothing', async () => {
    const service = await buildService();
    await expect(
      service.confirmPayment(USER, {
        razorpayPaymentId: 'pay_123',
        razorpaySubscriptionId: 'sub_123',
        razorpaySignature: 'not-the-right-signature',
      }),
    ).rejects.toThrow(InvalidPaymentSignatureException);
    expect(prisma.payment.upsert).not.toHaveBeenCalled();
  });

  it('throws when the user has no matching local subscription', async () => {
    const signature = paymentSignatureFor('pay_123', 'sub_123');
    prisma.subscription.findFirst.mockResolvedValue(null);

    const service = await buildService();
    await expect(
      service.confirmPayment(USER, {
        razorpayPaymentId: 'pay_123',
        razorpaySubscriptionId: 'sub_123',
        razorpaySignature: signature,
      }),
    ).rejects.toThrow(UnknownSubscriptionException);
    expect(prisma.payment.upsert).not.toHaveBeenCalled();
  });

  it('throws when Razorpay reports the payment as not captured', async () => {
    const signature = paymentSignatureFor('pay_123', 'sub_123');
    prisma.subscription.findFirst.mockResolvedValue({ id: 'sub-row-1', userId: USER });
    vi.mocked(fetchRazorpayPayment).mockResolvedValue({
      id: 'pay_123',
      status: 'failed',
      amount: 50000,
      currency: 'INR',
      order_id: null,
      error_code: 'BAD_REQUEST_ERROR',
      error_description: 'Card declined',
    });

    const service = await buildService();
    await expect(
      service.confirmPayment(USER, {
        razorpayPaymentId: 'pay_123',
        razorpaySubscriptionId: 'sub_123',
        razorpaySignature: signature,
      }),
    ).rejects.toThrow(InvalidPaymentSignatureException);
    expect(prisma.payment.upsert).not.toHaveBeenCalled();
  });

  it('throws when Razorpay credentials are not configured', async () => {
    const service = await buildService({});
    await expect(
      service.confirmPayment(USER, {
        razorpayPaymentId: 'pay_123',
        razorpaySubscriptionId: 'sub_123',
        razorpaySignature: 'anything',
      }),
    ).rejects.toThrow(BillingNotConfiguredException);
  });
});
