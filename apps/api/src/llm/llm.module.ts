import { Module } from '@nestjs/common';
import { AzureOpenAiClientService } from './azure-openai-client.service.js';
import { LlmService } from './llm.service.js';

@Module({
  providers: [AzureOpenAiClientService, LlmService],
  exports: [LlmService],
})
export class LlmModule {}
