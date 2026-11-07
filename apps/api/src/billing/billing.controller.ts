import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUserId, Public } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { type CreateSubscriptionDto, createSubscriptionSchema } from './billing.dto.js';
import { BillingService, type CreateSubscriptionResult } from './billing.service.js';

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
