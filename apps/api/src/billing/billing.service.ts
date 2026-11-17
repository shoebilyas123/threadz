import {
  PRICES,
  SUBSCRIPTION_INTERVALS,
  type Currency,
  type SubscriptionInterval,
} from '@brainstormer/shared';
import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { PaymentStatus, SubscriptionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ConfirmPaymentDto } from './billing.dto.js';
import { toCurrency } from './currency.js';
import {
  BillingNotConfiguredException,
  CurrencyNotSupportedException,
  InvalidPaymentSignatureException,
  UnknownSubscriptionException,
} from './billing.errors.js';
import {
  type RazorpayCredentials,
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  fetchRazorpayPayment,
  fetchRazorpaySubscription,
} from './razorpay-client.js';
import { verifyPaymentSignature } from './verify-payment-signature.js';
import { verifyWebhookSignature } from './verify-webhook-signature.js';

// A fixed, large billing-cycle count stands in for "indefinite" - Razorpay has no such flag.
// ~10 years either way; renewing beyond it is a known V0.0.1 limit, not handled here.
const TOTAL_COUNT: Record<SubscriptionInterval, number> = { MONTHLY: 120, YEARLY: 10 };

// Statuses a subscription can never leave once reached - everything else (including HALTED,
// where Razorpay is still retrying a failing mandate) still counts as "live" for guarding
// against double-subscribing and for resolving "the user's current subscription."
const TERMINAL_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  SubscriptionStatus.CANCELLED,
  SubscriptionStatus.COMPLETED,
  SubscriptionStatus.EXPIRED,
];

interface RazorpaySubscriptionEntity {
  id: string;
  status: string;
  current_start: number | null;
  current_end: number | null;
}

interface RazorpayPaymentEntity {
  id: string;
  status: string;
  amount: number;
  currency: string;
  order_id: string | null;
  error_code: string | null;
  error_description: string | null;
}

export interface CreateSubscriptionResult {
  subscriptionId: string;
  keyId: string;
}

export interface ConfirmPaymentResult {
  status: 'CAPTURED';
}

export interface PricingSummary {
  currency: Currency;
  prices: Record<SubscriptionInterval, number>;
  subscribable: boolean;
}

export interface SubscriptionHistoryEntry {
  id: string;
  interval: SubscriptionInterval;
  currency: Currency;
  status: SubscriptionStatus;
  label: 'active' | 'cancelled' | 'past';
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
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
   * Whether a currency has a plan configured for every billing interval, i.e. can actually be
   * subscribed to.
   * @param currency The currency to check.
   * @returns True if every interval has a Razorpay plan ID set.
   */
  private isCurrencySubscribable(currency: Currency): boolean {
    return SUBSCRIPTION_INTERVALS.every(
      (interval) => !!this.env[`RAZORPAY_PLAN_${currency}_${interval}` as const],
    );
  }

  /**
   * Finds the user's current (non-terminal) subscription row, if any - the most recently
   * created one that hasn't reached a terminal status. A user can have many historical rows,
   * but at most one current one.
   * @param userId The user whose current subscription to find.
   * @returns The current row, or `null` if the user has none in effect.
   */
  private currentSubscription(userId: string) {
    return this.prisma.subscription.findFirst({
      where: { userId, status: { notIn: TERMINAL_SUBSCRIPTION_STATUSES } },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Starts a Razorpay subscription for a plan/currency and records it as a new `CREATED`
   * lifecycle row, pending checkout. Rejects if the user already has a non-terminal
   * subscription (active, pending checkout, or being retried) to avoid double billing. The
   * web app opens Razorpay Checkout with the returned subscription ID; webhooks are what
   * actually activate it.
   * @param userId The subscribing user.
   * @param params The plan interval and currency to subscribe to.
   * @returns The Razorpay subscription ID and key ID, for Checkout.js.
   */
  async createSubscription(
    userId: string,
    params: { interval: SubscriptionInterval; currency: Currency },
  ): Promise<CreateSubscriptionResult> {
    const creds = this.credentials();
    if (!this.isCurrencySubscribable(params.currency)) {
      throw new CurrencyNotSupportedException();
    }

    const existing = await this.currentSubscription(userId);
    if (existing) {
      throw new ConflictException('You already have an active or pending subscription');
    }

    const planId = this.planId(params.interval, params.currency);
    const subscription = await createRazorpaySubscription(creds, {
      planId,
      totalCount: TOTAL_COUNT[params.interval],
    });

    await this.prisma.subscription.create({
      data: {
        userId,
        razorpaySubscriptionId: subscription.id,
        interval: params.interval,
        currency: params.currency,
        status: SubscriptionStatus.CREATED,
      },
    });

    return { subscriptionId: subscription.id, keyId: creds.keyId };
  }

  /**
   * Looks up the prices to show for a currency, already resolved from the caller's country.
   * @param currency The currency to price in.
   * @returns The currency and its monthly/yearly amounts, in the smallest unit.
   */
  getPricing(currency: Currency): PricingSummary {
    return {
      currency,
      prices: PRICES[currency],
      subscribable: this.isCurrencySubscribable(currency),
    };
  }

  /**
   * Cancels the user's current subscription at the end of its billing cycle - access
   * continues until `currentPeriodEnd`. Marks `cancelledAt` locally right away from
   * Razorpay's own response to the cancel call, rather than waiting on the webhook, mirroring
   * `confirmPayment`'s eager-sync approach.
   * @param userId The subscriber.
   */
  async cancelSubscription(userId: string): Promise<void> {
    const creds = this.credentials();
    const existing = await this.currentSubscription(userId);
    if (!existing) throw new NotFoundException('No subscription to cancel');

    const razorpaySubscription = await cancelRazorpaySubscription(
      creds,
      existing.razorpaySubscriptionId,
      { cancelAtCycleEnd: true },
    );

    const status = razorpaySubscription.status.toUpperCase();
    await this.prisma.subscription.update({
      where: { id: existing.id },
      data: {
        cancelledAt: new Date(),
        status: status in SubscriptionStatus ? (status as SubscriptionStatus) : existing.status,
        currentPeriodStart: razorpaySubscription.current_start
          ? new Date(razorpaySubscription.current_start * 1000)
          : existing.currentPeriodStart,
        currentPeriodEnd: razorpaySubscription.current_end
          ? new Date(razorpaySubscription.current_end * 1000)
          : existing.currentPeriodEnd,
      },
    });
  }

  /**
   * Lists the user's subscription lifecycle rows, newest first, each labeled for display.
   * Only the newest row can ever be `active` (renewing) or `cancelled` (pending, not yet
   * lapsed); every other row, and a newest row that has reached a terminal status, is `past`.
   * @param userId The user whose history to list.
   * @returns The subscription rows, newest first.
   */
  async getHistory(userId: string): Promise<SubscriptionHistoryEntry[]> {
    const rows = await this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row, index) => {
      const isCurrent = index === 0 && !TERMINAL_SUBSCRIPTION_STATUSES.includes(row.status);
      const label: SubscriptionHistoryEntry['label'] = !isCurrent
        ? 'past'
        : row.cancelledAt
          ? 'cancelled'
          : 'active';

      return {
        id: row.id,
        interval: row.interval,
        currency: row.currency,
        status: row.status,
        label,
        currentPeriodStart: row.currentPeriodStart,
        currentPeriodEnd: row.currentPeriodEnd,
        cancelledAt: row.cancelledAt,
        createdAt: row.createdAt,
      };
    });
  }

  /**
   * Verifies a payment signed by Checkout's `handler` callback, records it as `CAPTURED`,
   * and syncs the local subscription's status/period from Razorpay immediately - so the
   * plan unlocks without waiting on the webhook, which remains the authoritative, idempotent
   * fallback for cases where this call never happens (closed tab, dropped network) or the
   * subscription later changes again.
   * @param userId The confirming user.
   * @param params The payment/subscription IDs and signature from Checkout's `handler`.
   * @returns The confirmed payment's status.
   */
  async confirmPayment(userId: string, params: ConfirmPaymentDto): Promise<ConfirmPaymentResult> {
    const creds = this.credentials();

    if (
      !verifyPaymentSignature(
        params.razorpayPaymentId,
        params.razorpaySubscriptionId,
        params.razorpaySignature,
        creds.keySecret,
      )
    ) {
      throw new InvalidPaymentSignatureException();
    }

    const subscription = await this.prisma.subscription.findFirst({
      where: { userId, razorpaySubscriptionId: params.razorpaySubscriptionId },
    });
    if (!subscription) throw new UnknownSubscriptionException();

    const payment = await fetchRazorpayPayment(creds, params.razorpayPaymentId);
    if (payment.status !== 'captured') throw new InvalidPaymentSignatureException();

    await this.prisma.payment.upsert({
      where: { razorpayPaymentId: payment.id },
      create: {
        userId,
        subscriptionId: subscription.id,
        razorpayPaymentId: payment.id,
        razorpaySubscriptionId: params.razorpaySubscriptionId,
        razorpayOrderId: payment.order_id,
        status: PaymentStatus.CAPTURED,
        amount: payment.amount,
        currency: toCurrency(payment.currency) ?? subscription.currency,
      },
      update: {},
    });

    const razorpaySubscription = await fetchRazorpaySubscription(
      creds,
      params.razorpaySubscriptionId,
    );
    await this.applySubscriptionEvent(razorpaySubscription);

    return { status: 'CAPTURED' };
  }

  /**
   * Verifies and applies a Razorpay webhook event: subscription status/period changes, and
   * payment captures/failures recorded to the `Payment` ledger. This is the authoritative,
   * idempotent fallback for both - it may run before or after `confirmPayment` for the same
   * payment, and upserts on `razorpayPaymentId` either way.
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
      payload?: {
        subscription?: { entity?: RazorpaySubscriptionEntity };
        payment?: { entity?: RazorpayPaymentEntity };
      };
    };

    if (body.event?.startsWith('subscription.') && body.payload?.subscription?.entity) {
      await this.applySubscriptionEvent(body.payload.subscription.entity);
    }

    if (
      (body.event === 'payment.captured' || body.event === 'payment.failed') &&
      body.payload?.payment?.entity
    ) {
      await this.applyPaymentEvent(body.payload.payment.entity, body.payload.subscription?.entity);
    }
  }

  private async applySubscriptionEvent(entity: RazorpaySubscriptionEntity): Promise<void> {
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

  private async applyPaymentEvent(
    payment: RazorpayPaymentEntity,
    subscriptionEntity: RazorpaySubscriptionEntity | undefined,
  ): Promise<void> {
    const status = payment.status === 'captured' ? PaymentStatus.CAPTURED : PaymentStatus.FAILED;

    const matched = subscriptionEntity?.id
      ? await this.prisma.subscription.findFirst({
          where: { razorpaySubscriptionId: subscriptionEntity.id },
          select: { id: true, userId: true, currency: true },
        })
      : null;
    if (subscriptionEntity?.id && !matched) {
      this.logger.warn(`No local subscription for Razorpay subscription ${subscriptionEntity.id}`);
    }

    const currency = toCurrency(payment.currency) ?? matched?.currency;
    if (!currency) {
      this.logger.warn(`Unresolvable currency from Razorpay payment ${payment.id}`);
      return;
    }

    await this.prisma.payment.upsert({
      where: { razorpayPaymentId: payment.id },
      create: {
        userId: matched?.userId,
        subscriptionId: matched?.id,
        razorpayPaymentId: payment.id,
        razorpaySubscriptionId: subscriptionEntity?.id,
        razorpayOrderId: payment.order_id,
        status,
        amount: payment.amount,
        currency,
        errorCode: payment.error_code,
        errorDescription: payment.error_description,
      },
      update: {},
    });
  }
}
