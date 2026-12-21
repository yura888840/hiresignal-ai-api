import { Injectable } from '@nestjs/common';
import { GeminiClient } from './clients/gemini.client';
import { GeminiMapper } from './mapper/gemini.mapper';

@Injectable()
export class EmbeddingsService {
    constructor(
        private readonly geminiClient: GeminiClient,
        private readonly geminiMapper: GeminiMapper,
    ) {}

    async getEmbedding(text: string): Promise<number[]> {
        const request = this.geminiMapper.mapToGeminiEmbeddingRequest(text);
        const geminiResponse = await this.geminiClient.getEmbedding(request);

        return this.geminiMapper.mapGeminiEmbeddingResponseToDto(
            geminiResponse,
        );
    }
}
