import type { ByoLlmConfig } from '@brainstormer/shared';
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { type PutByoConfigDto, putByoConfigSchema } from './byo-llm.dto.js';
import { ByoLlmService, type TestResult } from './byo-llm.service.js';

@Controller('byo-llm')
export class ByoLlmController {
  constructor(private readonly byoLlm: ByoLlmService) {}

  @Get()
  get(@CurrentUserId() userId: string): Promise<ByoLlmConfig | null> {
    return this.byoLlm.get(userId);
  }

  @Put()
  upsert(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(putByoConfigSchema)) body: PutByoConfigDto,
  ): Promise<ByoLlmConfig> {
    return this.byoLlm.upsert(userId, body);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUserId() userId: string): Promise<void> {
    return this.byoLlm.delete(userId);
  }

  @Post('test')
  test(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(putByoConfigSchema)) body: PutByoConfigDto,
  ): Promise<TestResult> {
    return this.byoLlm.test(userId, body);
  }
}
