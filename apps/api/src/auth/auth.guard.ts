import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ACCESS_COOKIE, IS_PUBLIC_KEY } from './auth.constants.js';
import { SessionService } from './session.service.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.[ACCESS_COOKIE] as string | undefined;
    const userId = token ? this.sessions.verifyAccessToken(token) : null;

    if (isPublic) {
      if (userId) request.userId = userId;
      return true;
    }

    if (!userId) throw new UnauthorizedException('Not signed in');

    request.userId = userId;
    return true;
  }
}
