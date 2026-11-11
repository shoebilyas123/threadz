import {
  FREE_UNITS_PER_CYCLE,
  PAID_UNITS_PER_CYCLE,
  UNIT_OVERAGE_BUFFER,
} from '@brainstormer/shared';
import { Test } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const freeUser = () => {
  prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
  prisma.subscription.findFirst.mockResolvedValue(null);
};

const used = (units: number | null) =>
  prisma.usageEvent.aggregate.mockResolvedValue({ _sum: { units } });

describe('UsageService.ensureQuota (free tier)', () => {
  it('allows a call that fits within the free cap', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE - 1);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).resolves.toBeUndefined();
  });

  it('treats a missing usage sum as zero used', async () => {
    freeUser();
    used(null);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).resolves.toBeUndefined();
  });
});

describe('UsageService.ensureQuota (grace buffer)', () => {
  it('allows a call that overshoots the cap but stays within the buffer', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE - 2);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 2 + UNIT_OVERAGE_BUFFER)).resolves.toBeUndefined();
  });

  it('rejects with 402 once a call would pass the cap plus the buffer', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE - 2);

    const service = await buildService();
    const error = await service
      .ensureQuota(USER, 2 + UNIT_OVERAGE_BUFFER + 1)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(402);
  });

  it('rejects every call once no units are left, even a one-unit call', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).rejects.toThrow(HttpException);
  });

  it('keeps rejecting after a call overshot into the buffer', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE + 3);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).rejects.toThrow(HttpException);
  });

  it('allows a call while one unit is still left', async () => {
    freeUser();
    used(FREE_UNITS_PER_CYCLE - 1);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).resolves.toBeUndefined();
  });
});

describe('UsageService.ensureQuota (paid tier)', () => {
  it('uses the subscription period and the paid cap instead of the free one', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2020-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'ACTIVE',
      cancelledAt: null,
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    used(PAID_UNITS_PER_CYCLE - 1);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).resolves.toBeUndefined();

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
    used(PAID_UNITS_PER_CYCLE);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).rejects.toThrow(HttpException);
  });

  it('falls back to the free cycle when the subscription has no period dates yet', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2026-01-01') });
    prisma.subscription.findFirst.mockResolvedValue({
      status: 'CREATED',
      cancelledAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
    });
    used(FREE_UNITS_PER_CYCLE);

    const service = await buildService();
    await expect(service.ensureQuota(USER, 1)).rejects.toThrow(HttpException);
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

describe('UsageService - yearly subscriptions', () => {
  const yearly = {
    status: 'ACTIVE',
    interval: 'YEARLY',
    cancelledAt: null,
    currentPeriodStart: new Date('2026-03-10T08:00:00Z'),
    currentPeriodEnd: new Date('2027-03-10T08:00:00Z'),
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T00:00:00Z'));
    prisma.user.findUniqueOrThrow.mockResolvedValue({ createdAt: new Date('2020-01-01') });
    prisma.subscription.findFirst.mockResolvedValue(yearly);
    used(5);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts usage from the start of the current month of the subscription, not the year', async () => {
    const service = await buildService();

    await service.ensureQuota(USER, 1);

    expect(prisma.usageEvent.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ createdAt: { gte: new Date('2026-11-10T08:00:00Z') } }),
      }),
    );
  });

  it('resets units monthly while the plan itself runs to the end of the year', async () => {
    const service = await buildService();

    const summary = await service.getSummary(USER);

    expect(summary.cycleEnd).toEqual(new Date('2026-12-10T08:00:00Z'));
    expect(summary.periodEnd).toEqual(new Date('2027-03-10T08:00:00Z'));
    expect(summary.unitsCap).toBe(PAID_UNITS_PER_CYCLE);
  });

  it('keeps a monthly subscription on its own billing period', async () => {
    prisma.subscription.findFirst.mockResolvedValue({
      ...yearly,
      interval: 'MONTHLY',
      currentPeriodStart: new Date('2026-11-01'),
      currentPeriodEnd: new Date('2026-12-01'),
    });
    const service = await buildService();

    const summary = await service.getSummary(USER);

    expect(summary.cycleEnd).toEqual(new Date('2026-12-01'));
    expect(summary.periodEnd).toEqual(new Date('2026-12-01'));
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
    expect(summary.unitsCap).toBe(FREE_UNITS_PER_CYCLE);
    expect(summary.cancelAtPeriodEnd).toBe(false);
    expect(summary.periodEnd).toEqual(summary.cycleEnd);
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
