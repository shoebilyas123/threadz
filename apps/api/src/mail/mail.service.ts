import { Inject, Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { otpEmail } from './templates/otp-email.js';
import { waitlistEmail } from './templates/waitlist-email.js';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
  }

  /**
   * Delivers a sign-in code, or logs it when no mail provider is configured.
   * @param to Recipient email address.
   * @param code The one-time code.
   */
  async sendOtp(to: string, code: string): Promise<void> {
    if (!this.resend) {
      this.logger.log(`OTP for ${to}: ${code}`);
      return;
    }

    const { subject, html, text } = otpEmail(code, this.env.WEB_ORIGIN);
    const { error } = await this.resend.emails.send({
      from: this.env.RESEND_FROM,
      to,
      subject,
      html,
      text,
    });

    if (error) {
      this.logger.error(`Could not email ${to}: ${error.message}`);
      throw new Error('Could not send the code');
    }
  }

  /**
   * Sends a waitlist acknowledgement, or logs it when no mail provider is configured. Never
   * throws - the signup is already stored by the time this is called, so a delivery failure
   * here shouldn't fail the request.
   * @param to Recipient email address.
   */
  async sendWaitlistConfirmation(to: string): Promise<void> {
    if (!this.resend) {
      this.logger.log(`Waitlist confirmation for ${to}`);
      return;
    }

    const { subject, html, text } = waitlistEmail(this.env.WEB_ORIGIN);
    try {
      const { error } = await this.resend.emails.send({
        from: this.env.RESEND_FROM,
        to,
        subject,
        html,
        text,
      });
      if (error) this.logger.error(`Could not email ${to}: ${error.message}`);
    } catch (error) {
      this.logger.error(
        `Could not email ${to}: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }
}
