import { CONTACT_MESSAGE_LIMIT, CONTACT_MESSAGE_WINDOW_HOURS } from '@brainstormer/shared';
import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { OtpPurpose } from '../generated/prisma/client.js';
import { OtpService } from '../auth/otp.service.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SubmitContactMessageDto } from './contact.dto.js';

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly mail: MailService,
  ) {}

  /**
   * Sends a verification code to confirm an anonymous visitor owns the email they typed.
   * @param email Normalised email address.
   */
  async requestOtp(email: string): Promise<void> {
    const code = await this.otp.issue(email, OtpPurpose.CONTACT);
    await this.mail.sendOtp(email, code);
  }

  /**
   * Verifies the sender (skipping the OTP check when already signed in), enforces the per-email
   * rate limit, then stores the message and acknowledges it.
   * @param dto The submitted form fields.
   * @param sessionEmail The signed-in user's email, if any; verified sessions skip the OTP step.
   * @throws BadRequestException when anonymous and no code was supplied.
   * @throws HttpException 429 once the sender has exceeded the per-email message limit.
   */
  async submit(dto: SubmitContactMessageDto, sessionEmail: string | null): Promise<void> {
    const email = sessionEmail ?? dto.email;

    if (!sessionEmail) {
      if (!dto.code) throw new BadRequestException('A verification code is required');
      await this.otp.consume(email, OtpPurpose.CONTACT, dto.code);
    }

    const recentCount = await this.prisma.contactMessage.count({
      where: {
        email,
        createdAt: { gte: new Date(Date.now() - CONTACT_MESSAGE_WINDOW_HOURS * 60 * 60 * 1000) },
      },
    });
    if (recentCount >= CONTACT_MESSAGE_LIMIT) {
      throw new HttpException(
        'Too many messages from this email, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.prisma.contactMessage.create({
      data: { name: dto.name, email, category: dto.category, message: dto.message },
    });

    await this.mail.sendContactConfirmation(email);
    await this.mail.sendContactNotification({
      name: dto.name,
      email,
      category: dto.category,
      message: dto.message,
    });
  }
}
