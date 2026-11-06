import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { CookieOptions, Response } from 'express';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REFRESH_TTL_SECONDS,
} from './auth.constants.js';
import { generateOpaqueToken, hashSecret } from './crypto.js';

export interface AccessTokenPayload {
  sub: string;
}

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private cookieOptions(maxAgeSeconds: number, path: string): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.env.COOKIE_SECURE,
      path,
      maxAge: maxAgeSeconds * 1000,
    };
  }

  private fingerprint(token: string): string {
    return hashSecret(this.env.JWT_REFRESH_SECRET, token);
  }

  /**
   * Verifies an access token.
   * @param token The signed access token.
   * @returns The user id it was issued for, or null when it is not usable.
   */
  verifyAccessToken(token: string): string | null {
    try {
      const payload = this.jwt.verify<AccessTokenPayload>(token, {
        secret: this.env.JWT_ACCESS_SECRET,
      });
      return payload.sub;
    } catch {
      return null;
    }
  }

  /**
   * Starts a new session and writes both cookies.
   * @param userId The user signing in.
   * @param response The response to attach cookies to.
   */
  async issue(userId: string, response: Response): Promise<void> {
    const refreshToken = generateOpaqueToken();

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.fingerprint(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    });

    const accessToken = this.jwt.sign(
      { sub: userId },
      { secret: this.env.JWT_ACCESS_SECRET, expiresIn: ACCESS_TTL_SECONDS },
    );

    response.cookie(ACCESS_COOKIE, accessToken, this.cookieOptions(ACCESS_TTL_SECONDS, '/api'));
    response.cookie(
      REFRESH_COOKIE,
      refreshToken,
      this.cookieOptions(REFRESH_TTL_SECONDS, REFRESH_COOKIE_PATH),
    );
  }

  /**
   * Exchanges a refresh token for a new session, rotating the old one.
   * @param token The refresh token presented by the client.
   * @param response The response to attach new cookies to.
   * @returns The user id the session belongs to.
   * @throws UnauthorizedException when the token is unknown, expired or already used.
   */
  async rotate(token: string | undefined, response: Response): Promise<string> {
    if (!token) throw new UnauthorizedException('Not signed in');

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.fingerprint(token) },
    });

    if (!stored) throw new UnauthorizedException('Not signed in');

    if (stored.revokedAt) {
      this.logger.warn(`Reused refresh token for user ${stored.userId}; revoking all sessions`);
      await this.revokeAll(stored.userId);
      this.clear(response);
      throw new UnauthorizedException('Not signed in');
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Not signed in');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    await this.issue(stored.userId, response);
    return stored.userId;
  }

  /**
   * Ends the session the token belongs to and clears both cookies.
   * @param token The refresh token presented by the client, if any.
   * @param response The response to clear cookies on.
   */
  async revoke(token: string | undefined, response: Response): Promise<void> {
    if (token) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: this.fingerprint(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    this.clear(response);
  }

  /**
   * Revokes every live session for a user.
   * @param userId The user whose sessions end.
   */
  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Removes both session cookies from the browser.
   * @param response The response to clear cookies on.
   */
  clear(response: Response): void {
    response.clearCookie(ACCESS_COOKIE, { ...this.cookieOptions(0, '/api'), maxAge: undefined });
    response.clearCookie(REFRESH_COOKIE, {
      ...this.cookieOptions(0, REFRESH_COOKIE_PATH),
      maxAge: undefined,
    });
  }
}
