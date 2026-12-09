import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { GeminiClient } from './clients/gemini.client';
import { GeminiMapper } from './mapper/gemini.mapper';

@Module({
  controllers: [AiController],
  providers: [AiService, GeminiClient, GeminiMapper],
})
export class AiModule {}
