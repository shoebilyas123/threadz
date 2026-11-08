import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { type JoinWaitlistDto, joinWaitlistSchema } from './waitlist.dto.js';
import { WaitlistService } from './waitlist.service.js';

@Public()
@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly waitlist: WaitlistService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async join(
    @Body(new ZodValidationPipe(joinWaitlistSchema)) body: JoinWaitlistDto,
  ): Promise<{ joined: true }> {
    await this.waitlist.join(body);
    return { joined: true };
  }
}
