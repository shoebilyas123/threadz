import type { Currency, SubscriptionInterval } from '@brainstormer/shared';
import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { SubscriptionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BillingNotConfiguredException } from './billing.errors.js';
import {
  type RazorpayCredentials,
  cancelRazorpaySubscription,
  createRazorpaySubscription,
} from './razorpay-client.js';
import { verifyWebhookSignature } from './verify-webhook-signature.js';

// A fixed, large billing-cycle count stands in for "indefinite" - Razorpay has no such flag.
// ~10 years either way; renewing beyond it is a known V0.0.1 limit, not handled here.
const TOTAL_COUNT: Record<SubscriptionInterval, number> = { MONTHLY: 120, YEARLY: 10 };

interface RazorpaySubscriptionEntity {
  id: string;
  status: string;
  current_start: number | null;
  current_end: number | null;
}

export interface CreateSubscriptionResult {
  subscriptionId: string;
  keyId: string;
}

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private credentials(): RazorpayCredentials {
    if (!this.env.RAZORPAY_KEY_ID || !this.env.RAZORPAY_KEY_SECRET) {
      throw new BillingNotConfiguredException();
    }
    return { keyId: this.env.RAZORPAY_KEY_ID, keySecret: this.env.RAZORPAY_KEY_SECRET };
  }

  private planId(interval: SubscriptionInterval, currency: Currency): string {
    const key = `RAZORPAY_PLAN_${currency}_${interval}` as const;
    const value = this.env[key];
    if (!value) throw new BillingNotConfiguredException();
    return value;
  }

  /**
   * Starts a Razorpay subscription for a plan/currency and records it as `CREATED`, pending
   * checkout. The web app opens Razorpay Checkout with the returned subscription ID; webhooks
   * are what actually activate it.
   * @param userId The subscribing user.
   * @param params The plan interval and currency to subscribe to.
   * @returns The Razorpay subscription ID and key ID, for Checkout.js.
   */
  async createSubscription(
    userId: string,
    params: { interval: SubscriptionInterval; currency: Currency },
  ): Promise<CreateSubscriptionResult> {
    const creds = this.credentials();
    const planId = this.planId(params.interval, params.currency);

    const subscription = await createRazorpaySubscription(creds, {
      planId,
      totalCount: TOTAL_COUNT[params.interval],
    });

    await this.prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        razorpaySubscriptionId: subscription.id,
        interval: params.interval,
        currency: params.currency,
        status: SubscriptionStatus.CREATED,
      },
      update: {
        razorpaySubscriptionId: subscription.id,
        interval: params.interval,
        currency: params.currency,
        status: SubscriptionStatus.CREATED,
        currentPeriodStart: null,
        currentPeriodEnd: null,
      },
    });

    return { subscriptionId: subscription.id, keyId: creds.keyId };
  }

  /**
   * Cancels the user's Razorpay subscription immediately. The local row updates when the
   * resulting `subscription.cancelled` webhook arrives, same as every other status change.
   * @param userId The subscriber.
   */
  async cancelSubscription(userId: string): Promise<void> {
    const creds = this.credentials();
    const existing = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!existing) throw new NotFoundException('No subscription to cancel');

    await cancelRazorpaySubscription(creds, existing.razorpaySubscriptionId);
  }

  /**
   * Verifies and applies a Razorpay webhook event, updating the matching `Subscription` row.
   * This is the only writer of subscription status/period after creation.
   * @param rawBody The exact request bytes (needed for signature verification).
   * @param signature The `X-Razorpay-Signature` header.
   */
  async handleWebhookEvent(rawBody: Buffer, signature: string | undefined): Promise<void> {
    if (!this.env.RAZORPAY_WEBHOOK_SECRET) throw new BillingNotConfiguredException();
    if (
      !signature ||
      !verifyWebhookSignature(rawBody, signature, this.env.RAZORPAY_WEBHOOK_SECRET)
    ) {
      this.logger.warn('Rejected a webhook call with an invalid signature');
      return;
    }

    const body = JSON.parse(rawBody.toString('utf8')) as {
      event?: string;
      payload?: { subscription?: { entity?: RazorpaySubscriptionEntity } };
    };
    const entity = body.payload?.subscription?.entity;
    if (!body.event?.startsWith('subscription.') || !entity) return;

    const status = entity.status.toUpperCase();
    if (!(status in SubscriptionStatus)) {
      this.logger.warn(`Unknown subscription status from Razorpay: ${entity.status}`);
      return;
    }

    await this.prisma.subscription.updateMany({
      where: { razorpaySubscriptionId: entity.id },
      data: {
        status: status as SubscriptionStatus,
        currentPeriodStart: entity.current_start ? new Date(entity.current_start * 1000) : null,
        currentPeriodEnd: entity.current_end ? new Date(entity.current_end * 1000) : null,
      },
    });
  }
}
