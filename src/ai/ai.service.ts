import { Injectable } from '@nestjs/common';
import { AskAiRequestDto } from './dto/ask-ai-request.dto';
import { AskAiResponseDto } from './dto/ask-ai-response.dto';
import { GeminiMapper } from './mapper/gemini.mapper';
import { GeminiClient } from './clients/gemini.client';

@Injectable()
export class AiService {
  constructor(
    private readonly geminiMapper: GeminiMapper,
    private readonly geminiClient: GeminiClient,
  ) {}

  async requestModel(requestDto: AskAiRequestDto): Promise<AskAiResponseDto> {
    const geminiRequest = this.geminiMapper.mapToGeminiRequest(requestDto);

    const geminiResponse = await this.geminiClient.generateContent(geminiRequest);
    
    return this.geminiMapper.mapGeminiResponseToDto(geminiResponse);
  }
}
