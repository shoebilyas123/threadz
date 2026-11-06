import { Controller, Get } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { type UsageSummary, UsageService } from './usage.service.js';

@Controller('usage')
export class UsageController {
  constructor(private readonly usage: UsageService) {}

  @Get()
  getSummary(@CurrentUserId() userId: string): Promise<UsageSummary> {
    return this.usage.getSummary(userId);
  }
}
