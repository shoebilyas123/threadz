import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { OtpPurpose } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OtpService } from './otp.service.js';

interface GoogleIdentity {
  sub: string;
  email: string;
  name?: string;
}

@Injectable()
export class AuthService {
  private readonly google: OAuth2Client | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly mail: MailService,
    @Inject(ENV) private readonly env: Env,
  ) {
    this.google = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;
  }

  /**
   * Sends a sign-in code to an email address.
   * @param email Normalised email address.
   */
  async requestOtp(email: string): Promise<void> {
    const code = await this.otp.issue(email, OtpPurpose.LOGIN);
    await this.mail.sendOtp(email, code);
  }

  /**
   * Verifies a sign-in code and returns the matching user, creating one if needed.
   * @param email Normalised email address.
   * @param code The code the user typed.
   * @returns The signed-in user's id.
   */
  async verifyOtp(email: string, code: string): Promise<string> {
    await this.otp.consume(email, OtpPurpose.LOGIN, code);
    const user = await this.prisma.user.upsert({
      where: { email },
      create: { email },
      update: {},
      select: { id: true },
    });
    return user.id;
  }

  private async verifyGoogleCredential(credential: string): Promise<GoogleIdentity> {
    if (!this.google || !this.env.GOOGLE_CLIENT_ID) {
      throw new ServiceUnavailableException('Google sign-in is not configured');
    }

    const ticket = await this.google
      .verifyIdToken({ idToken: credential, audience: this.env.GOOGLE_CLIENT_ID })
      .catch(() => null);

    const payload = ticket?.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException('Could not verify that Google account');
    }

    return { sub: payload.sub, email: payload.email.toLowerCase(), name: payload.name };
  }

  /**
   * Signs in with a Google ID token, linking it to an existing email account when one exists.
   * @param credential The ID token from Google Identity Services.
   * @returns The signed-in user's id.
   */
  async signInWithGoogle(credential: string): Promise<string> {
    const identity = await this.verifyGoogleCredential(credential);

    const linked = await this.prisma.user.findUnique({
      where: { googleSub: identity.sub },
      select: { id: true },
    });
    if (linked) return linked.id;

    const user = await this.prisma.user.upsert({
      where: { email: identity.email },
      create: { email: identity.email, googleSub: identity.sub, name: identity.name },
      update: { googleSub: identity.sub },
      select: { id: true },
    });
    return user.id;
  }
}
