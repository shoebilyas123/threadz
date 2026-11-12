import { BadRequestException, HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import type { OtpPurpose } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  OTP_DIGITS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from './auth.constants.js';
import { digestsMatch, generateOtpCode, hashSecret } from './crypto.js';

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private fingerprint(email: string, purpose: OtpPurpose, code: string): string {
    return hashSecret(this.env.OTP_PEPPER, `${purpose}:${email}:${code}`);
  }

  /**
   * Issues a fresh code for an email and purpose, retiring any code of that purpose still
   * outstanding. A pending code for a different purpose on the same email is left untouched.
   * @param email Normalised email address.
   * @param purpose What the code is being issued for.
   * @returns The plaintext code, to be delivered out of band.
   * @throws HttpException 429 while the resend cooldown is active.
   */
  async issue(email: string, purpose: OtpPurpose): Promise<string> {
    const latest = await this.prisma.otpCode.findFirst({
      where: { email, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (latest) {
      const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000;
      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds);
        throw new HttpException(
          `Wait ${wait}s before asking for another code`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const code = generateOtpCode(OTP_DIGITS);

    await this.prisma.$transaction([
      this.prisma.otpCode.updateMany({
        where: { email, purpose, consumedAt: null },
        data: { consumedAt: new Date() },
      }),
      this.prisma.otpCode.create({
        data: {
          email,
          purpose,
          codeHash: this.fingerprint(email, purpose, code),
          expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
        },
      }),
    ]);

    return code;
  }

  /**
   * Checks a submitted code for a purpose and consumes it on success.
   * @param email Normalised email address.
   * @param purpose What the code was issued for.
   * @param code The code the user typed.
   * @throws BadRequestException when the code is missing, expired, exhausted or wrong.
   */
  async consume(email: string, purpose: OtpPurpose, code: string): Promise<void> {
    const record = await this.prisma.otpCode.findFirst({
      where: { email, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('That code is not valid');
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await this.prisma.otpCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      throw new BadRequestException('Too many wrong attempts, ask for a new code');
    }

    if (!digestsMatch(record.codeHash, this.fingerprint(email, purpose, code))) {
      await this.prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('That code is not valid');
    }

    await this.prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
  }
}
