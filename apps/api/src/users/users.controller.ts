import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  type UpdateProfileDto,
  type UpdateReviewSettingsDto,
  updateProfileSchema,
  updateReviewSettingsSchema,
} from './users.dto.js';
import { type CurrentUser, UsersService } from './users.service.js';

@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUserId() userId: string): Promise<CurrentUser> {
    return this.users.findCurrent(userId);
  }

  @Patch()
  updateProfile(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileDto,
  ): Promise<CurrentUser> {
    return this.users.updateProfile(userId, body);
  }

  @Patch('review-settings')
  updateReviewSettings(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(updateReviewSettingsSchema)) body: UpdateReviewSettingsDto,
  ): Promise<CurrentUser> {
    return this.users.updateReviewSettings(userId, body);
  }
}
