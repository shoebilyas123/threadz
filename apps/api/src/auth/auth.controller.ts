import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { REFRESH_COOKIE } from './auth.constants.js';
import { Public } from './auth.decorators.js';
import {
  type GoogleSignInDto,
  type RequestOtpDto,
  type VerifyOtpDto,
  googleSignInSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session.service.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Post('otp/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async requestOtp(
    @Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpDto,
  ): Promise<{ sent: true }> {
    await this.auth.requestOtp(body.email);
    return { sent: true };
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ userId: string }> {
    const userId = await this.auth.verifyOtp(body.email, body.code);
    await this.sessions.issue(userId, response);
    return { userId };
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async google(
    @Body(new ZodValidationPipe(googleSignInSchema)) body: GoogleSignInDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ userId: string }> {
    const userId = await this.auth.signInWithGoogle(body.credential);
    await this.sessions.issue(userId, response);
    return { userId };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ userId: string }> {
    const token = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    const userId = await this.sessions.rotate(token, response);
    return { userId };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    await this.sessions.revoke(token, response);
  }
}
