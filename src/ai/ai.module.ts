import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { GeminiClient } from './clients/gemini.client';
import { GeminiGenAiClient } from './clients/gemini-gen-ai.client';
import { GeminiMapper } from './mapper/gemini.mapper';
import { EmbeddingsService } from './embeddings.service';

@Module({
    controllers: [],
    providers: [
        AiService,
        GeminiClient,
        GeminiMapper,
        EmbeddingsService,
        GeminiGenAiClient,
    ],
    exports: [EmbeddingsService, AiService],
})
export class AiModule {}
