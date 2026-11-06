import { Module } from '@nestjs/common';
import { ByoLlmClientService } from './byo-llm-client.service.js';
import { ByoLlmController } from './byo-llm.controller.js';
import { ByoLlmService } from './byo-llm.service.js';

@Module({
  controllers: [ByoLlmController],
  providers: [ByoLlmService, ByoLlmClientService],
  exports: [ByoLlmService, ByoLlmClientService],
})
export class ByoLlmModule {}
