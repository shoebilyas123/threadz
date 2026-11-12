import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUserId, Public } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type RequestContactOtpDto,
  type SubmitContactMessageDto,
  requestContactOtpSchema,
  submitContactMessageSchema,
} from './contact.dto.js';
import { ContactService } from './contact.service.js';

@Public()
@Controller('contact')
export class ContactController {
  constructor(
    private readonly contact: ContactService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('otp/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async requestOtp(
    @Body(new ZodValidationPipe(requestContactOtpSchema)) body: RequestContactOtpDto,
  ): Promise<{ sent: true }> {
    await this.contact.requestOtp(body.email);
    return { sent: true };
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async submit(
    @Body(new ZodValidationPipe(submitContactMessageSchema)) body: SubmitContactMessageDto,
    @CurrentUserId() userId: string | undefined,
  ): Promise<{ sent: true }> {
    const sessionEmail = userId
      ? ((await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } }))
          ?.email ?? null)
      : null;

    await this.contact.submit(body, sessionEmail);
    return { sent: true };
  }
}
