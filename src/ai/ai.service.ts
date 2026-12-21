import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AskAiRequestDto } from './dto/ask-ai-request.dto';
import { AskAiResponseDto } from './dto/ask-ai-response.dto';
import { GeminiMapper } from './mapper/gemini.mapper';
import { GeminiClient } from './clients/gemini.client';
import { GeminiGenAiClient } from './clients/gemini-gen-ai.client';
import { ConfigurationException } from '../exceptions/types/configuration.exception';

@Injectable()
export class AiService {
    private readonly primaryGenerationProvider: string;

    constructor(
        private readonly geminiMapper: GeminiMapper,
        private readonly geminiClient: GeminiClient,
        private readonly configService: ConfigService,
        private readonly geminiGenAiClient: GeminiGenAiClient,
    ) {
        this.primaryGenerationProvider = this.configService.getOrThrow(
            'PRIMARY_GENERATION_PROVIDER',
        );
    }

    async requestModel(requestDto: AskAiRequestDto): Promise<AskAiResponseDto> {
        const geminiRequest = this.geminiMapper.mapToGeminiRequest(requestDto);

        const geminiResponse =
            await this.geminiClient.generateContent(geminiRequest);

        return this.geminiMapper.mapGeminiResponseToDto(geminiResponse);
    }

    async generateResponse(prompt: string): Promise<string> {
        switch (this.primaryGenerationProvider) {
            case 'openai':
                // вызвать клиент openai
                return '';
            case 'google':
                return this.geminiGenAiClient.generateContent(prompt);
            default:
                throw new ConfigurationException(
                    `${this.primaryGenerationProvider} is not supported`,
                );
        }
    }
}
