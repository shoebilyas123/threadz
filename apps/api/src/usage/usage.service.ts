import { FREE_UNITS_PER_CYCLE, PAID_UNITS_PER_CYCLE } from '@brainstormer/shared';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { SubscriptionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { monthlyWindowSince } from './billing-cycle.js';

export interface UsageSummary {
  plan: 'FREE' | 'PAID';
  unitsUsed: number;
  unitsCap: number;
  cycleEnd: Date;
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
      return {
        plan: 'PAID',
        start: subscription.currentPeriodStart,
        end: subscription.currentPeriodEnd,
        cap: PAID_UNITS_PER_CYCLE,
        cancelAtPeriodEnd: subscription.cancelledAt !== null,
      };
    }

    const { start, end } = monthlyWindowSince(user.createdAt, new Date());
    return { plan: 'FREE', start, end, cap: FREE_UNITS_PER_CYCLE, cancelAtPeriodEnd: false };
  }

  private async unitsUsedSince(userId: string, start: Date): Promise<number> {
    const result = await this.prisma.usageEvent.aggregate({
      where: { userId, createdAt: { gte: start } },
      _sum: { units: true },
    });
    return result._sum.units ?? 0;
  }

  /**
   * Checks whether the user has quota left in their current cycle.
   * @param userId The user about to consume units.
   * @throws HttpException 402 when the cycle's cap has already been reached.
   */
  async ensureQuota(userId: string): Promise<void> {
    const cycle = await this.currentCycle(userId);
    const used = await this.unitsUsedSince(userId, cycle.start);

    if (used >= cycle.cap) {
      throw new HttpException(
        'You have used all of your reviews for this billing period',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
  }

  /**
   * Records a completed review's cost. Units are always charged in full, even if that pushes
   * the user over their cap - the next call is what gets rejected, matching "allow, clamp to 0".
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
   * Summarizes the user's current cycle for display (plan, usage, cap, when it resets).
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
      cancelAtPeriodEnd: cycle.cancelAtPeriodEnd,
    };
  }
}
