import { SetMetadata, createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { IS_PUBLIC_KEY } from './auth.constants.js';
import type { AuthenticatedRequest } from './auth.guard.js';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const CurrentUserId = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
  return request.userId;
});
