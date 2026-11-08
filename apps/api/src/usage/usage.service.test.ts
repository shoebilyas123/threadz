import { Test } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsageService } from './usage.service.js';

const prisma = {
  user: { findUniqueOrThrow: vi.fn<() => unknown>() },
  subscription: { findFirst: vi.fn<() => unknown>() },
  usageEvent: { aggregate: vi.fn<() => unknown>(), create: vi.fn<() => unknown>() },
};

const USER = 'user-1';

async function buildService(): Promise<UsageService> {
  const moduleRef = await Test.createTestingModule({
    providers: [UsageService],
  })
    .useMocker((token) => (token === PrismaService ? prisma : undefined))
    .compile();
  return moduleRef.get(UsageService);
}

beforeEach(() => {
  prisma.user.findUniqueOrThrow.mockReset();
  prisma.subscription.findFirst.mockReset();
  prisma.usageEvent.aggregate.mockReset();
  prisma.usageEvent.create.mockReset();
});

describe('UsageService.ensureQuota (free tier)', () => {
  it('allows a call when under the free cap', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 29 } });

    const service = await buildService();
    await expect(service.ensureQuota(USER)).resolves.toBeUndefined();
  });

  it('rejects with 402 once the free cap (30) is reached', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 30 } });

    const service = await buildService();
    const error = await service.ensureQuota(USER).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(402);
  });

  it('treats a missing usage sum as zero used', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: null } });

    const service = await buildService();
    await expect(service.ensureQuota(USER)).resolves.toBeUndefined();
  });
});

describe('UsageService.ensureQuota (paid tier)', () => {
  it('uses the subscription period and the paid cap (3000) instead of the free one', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2020-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'ACTIVE',
      cancelledAt: null,
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 2999 } });

    const service = await buildService();
    await expect(service.ensureQuota(USER)).resolves.toBeUndefined();

    expect(prisma.usageEvent.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ createdAt: { gte: new Date('2026-11-01') } }),
      }),
    );
  });

  it('rejects once the paid cap is reached', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2020-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'ACTIVE',
      cancelledAt: null,
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 3000 } });

    const service = await buildService();
    await expect(service.ensureQuota(USER)).rejects.toThrow(HttpException);
  });

  it('falls back to the free cycle when the subscription has no period dates yet', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'CREATED',
      cancelledAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
    });
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 30 } });

    const service = await buildService();
    await expect(service.ensureQuota(USER)).rejects.toThrow(HttpException);
  });
});

describe('UsageService.record', () => {
  it('writes a usage event with the given fields', async () => {
    const service = await buildService();
    await service.record({
      userId: USER,
      reviewId: 'r1',
      units: 1,
      inputTokens: 450,
      outputTokens: 120,
      model: 'claude-haiku-5-5',
    });

    expect(prisma.usageEvent.create).toHaveBeenCalledWith({
      data: {
        userId: USER,
        reviewId: 'r1',
        units: 1,
        inputTokens: 450,
        outputTokens: 120,
        model: 'claude-haiku-5-5',
      },
    });
  });
});

describe('UsageService.getSummary', () => {
  it('reports the free plan, usage and cycle end', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 5 } });

    const service = await buildService();
    const summary = await service.getSummary(USER);

    expect(summary.plan).toBe('FREE');
    expect(summary.unitsUsed).toBe(5);
    expect(summary.unitsCap).toBe(30);
    expect(summary.cancelAtPeriodEnd).toBe(false);
  });

  it('reports cancelAtPeriodEnd true when the current subscription has been cancelled', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2020-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'ACTIVE',
      cancelledAt: new Date('2026-11-05'),
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units: 5 } });

    const service = await buildService();
    const summary = await service.getSummary(USER);

    expect(summary.plan).toBe('PAID');
    expect(summary.cancelAtPeriodEnd).toBe(true);
  });
});
