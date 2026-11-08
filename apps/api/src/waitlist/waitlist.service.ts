import { Injectable } from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { JoinWaitlistDto } from './waitlist.dto.js';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class WaitlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  /**
   * Adds an email to the waitlist and sends an acknowledgement. A repeat signup is a silent
   * success, not an error - so resubmitting can't be used to re-trigger mail to one address.
   * @param dto The email joining the waitlist.
   */
  async join(dto: JoinWaitlistDto): Promise<void> {
    try {
      await this.prisma.waitlistSignup.create({ data: { email: dto.email } });
    } catch (error) {
      if (isUniqueViolation(error)) return;
      throw error;
    }

    await this.mail.sendWaitlistConfirmation(dto.email);
  }
}
