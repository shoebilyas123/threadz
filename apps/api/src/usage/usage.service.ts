import {
  FREE_UNITS_PER_CYCLE,
  PAID_UNITS_PER_CYCLE,
  UNIT_OVERAGE_BUFFER,
} from '@brainstormer/shared';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { SubscriptionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { monthlyWindowSince } from './billing-cycle.js';

export interface UsageSummary {
  plan: 'FREE' | 'PAID';
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: Date;
  periodEnd: Date;
  cancelAtPeriodEnd: boolean;
}

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['ACTIVE', 'AUTHENTICATED']);
const TERMINAL_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  SubscriptionStatus.CANCELLED,
  SubscriptionStatus.COMPLETED,
  SubscriptionStatus.EXPIRED,
];

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  private async currentCycle(userId: string): Promise<{
    plan: 'FREE' | 'PAID';
    start: Date;
    end: Date;
    periodEnd: Date;
    cap: number;
    cancelAtPeriodEnd: boolean;
  }> {
    const [user, subscription] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { createdAt: true } }),
      this.prisma.subscription.findFirst({
        where: { userId, status: { notIn: TERMINAL_SUBSCRIPTION_STATUSES } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const isPaid =
      subscription !== null &&
      ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status) &&
      subscription.currentPeriodStart !== null &&
      subscription.currentPeriodEnd !== null;

    if (isPaid && subscription?.currentPeriodStart && subscription.currentPeriodEnd) {
      const { start, end } =
        subscription.interval === 'YEARLY'
          ? monthlyWindowSince(subscription.currentPeriodStart, new Date())
          : { start: subscription.currentPeriodStart, end: subscription.currentPeriodEnd };

      return {
        plan: 'PAID',
        start,
        end,
        periodEnd: subscription.currentPeriodEnd,
        cap: PAID_UNITS_PER_CYCLE,
        cancelAtPeriodEnd: subscription.cancelledAt !== null,
      };
    }

    const { start, end } = monthlyWindowSince(user.createdAt, new Date());
    return {
      plan: 'FREE',
      start,
      end,
      periodEnd: end,
      cap: FREE_UNITS_PER_CYCLE,
      cancelAtPeriodEnd: false,
    };
  }

  private async unitsUsedSince(userId: string, start: Date): Promise<number> {
    const result = await this.prisma.usageEvent.aggregate({
      where: { userId, createdAt: { gte: start } },
      _sum: { units: true },
    });
    return result._sum.units ?? 0;
  }

  /**
   * Checks whether a call fits the user's current cycle. With no units left nothing runs; with
   * some left, a call may overshoot the cap by up to the grace buffer.
   * @param userId The user about to consume units.
   * @param units What the call will cost.
   * @throws HttpException 402 when no units are left, or the call would pass the cap plus the buffer.
   */
  async ensureQuota(userId: string, units: number): Promise<void> {
    const cycle = await this.currentCycle(userId);
    const used = await this.unitsUsedSince(userId, cycle.start);

    if (used >= cycle.cap || used + units > cycle.cap + UNIT_OVERAGE_BUFFER) {
      throw new HttpException(
        'You have used all of your reviews for this billing period',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
  }

  /**
   * Records a completed review's cost. Units are always charged in full, including any that
   * land in the grace buffer past the cap.
   * @param params The user, the review it belongs to, and the usage to record.
   */
  async record(params: {
    userId: string;
    reviewId: string | null;
    units: number;
    inputTokens: number;
    outputTokens: number;
    model: string;
  }): Promise<void> {
    await this.prisma.usageEvent.create({ data: params });
  }

  /**
   * Summarizes the user's current cycle for display (plan, usage, cap, when units reset, and when
   * the plan period ends - which differs from the reset only for yearly subscriptions).
   * @param userId The user to summarize.
   * @returns The usage summary.
   */
  async getSummary(userId: string): Promise<UsageSummary> {
    const cycle = await this.currentCycle(userId);
    const unitsUsed = await this.unitsUsedSince(userId, cycle.start);
    return {
      plan: cycle.plan,
      unitsUsed,
      unitsCap: cycle.cap,
      cycleEnd: cycle.end,
      periodEnd: cycle.periodEnd,
      cancelAtPeriodEnd: cycle.cancelAtPeriodEnd,
    };
  }
}
