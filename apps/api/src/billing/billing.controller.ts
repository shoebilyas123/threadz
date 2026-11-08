import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUserId, Public } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  type ConfirmPaymentDto,
  type CreateSubscriptionDto,
  confirmPaymentSchema,
  createSubscriptionSchema,
} from './billing.dto.js';
import {
  BillingService,
  type ConfirmPaymentResult,
  type CreateSubscriptionResult,
  type SubscriptionHistoryEntry,
} from './billing.service.js';

@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Post('subscriptions')
  createSubscription(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createSubscriptionSchema)) body: CreateSubscriptionDto,
  ): Promise<CreateSubscriptionResult> {
    return this.billing.createSubscription(userId, body);
  }

  @Post('cancel')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancelSubscription(@CurrentUserId() userId: string): Promise<void> {
    return this.billing.cancelSubscription(userId);
  }

  @Post('confirm')
  confirmPayment(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(confirmPaymentSchema)) body: ConfirmPaymentDto,
  ): Promise<ConfirmPaymentResult> {
    return this.billing.confirmPayment(userId, body);
  }

  @Get('history')
  getHistory(@CurrentUserId() userId: string): Promise<SubscriptionHistoryEntry[]> {
    return this.billing.getHistory(userId);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  webhook(@Req() request: RawBodyRequest<Request>): Promise<void> {
    const signature = request.headers['x-razorpay-signature'];
    return this.billing.handleWebhookEvent(
      request.rawBody ?? Buffer.alloc(0),
      typeof signature === 'string' ? signature : undefined,
    );
  }
}
