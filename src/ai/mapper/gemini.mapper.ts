import { Injectable } from '@nestjs/common';
import {
    GeminiContent,
    GeminiPart,
    GeminiRequest,
} from '../models/gemini/gemini-request.model';
import {
    GeminiEmbeddingContent,
    GeminiEmbeddingPart,
    GeminiEmbeddingRequest,
} from '../models/gemini/gemini-embeddings-request.model';
import { AskAiRequestDto } from '../dto/ask-ai-request.dto';
import { AskAiResponseDto } from '../dto/ask-ai-response.dto';
import { GeminiResponse } from '../models/gemini/gemini-response.model';
import { GeminiEmbeddingsResponse } from '../models/gemini/gemini-embeddings-response.model';

@Injectable()
export class GeminiMapper {
    mapToGeminiRequest(askAiRequest: AskAiRequestDto): GeminiRequest {
        const geminiPart = new GeminiPart();
        geminiPart.text = askAiRequest.message;

        const geminiContent = new GeminiContent();
        geminiContent.parts.push(geminiPart);

        const geminiRequest = new GeminiRequest();
        geminiRequest.contents.push(geminiContent);

        return geminiRequest;
    }

    mapGeminiResponseToDto(geminiResponse: GeminiResponse): AskAiResponseDto {
        const askAiResponse = new AskAiResponseDto();
        if (
            geminiResponse.candidates.length > 0 &&
            geminiResponse.candidates[0].content.parts.length > 0
        ) {
            askAiResponse.message =
                geminiResponse.candidates[0].content.parts[0].text;
        }

        return askAiResponse;
    }

    mapToGeminiEmbeddingRequest(askAiRequest: string): GeminiEmbeddingRequest {
        const geminiPart = new GeminiEmbeddingPart();
        geminiPart.text = askAiRequest;

        const geminiContent = new GeminiEmbeddingContent();
        geminiContent.parts.push(geminiPart);

        const geminiRequest = new GeminiEmbeddingRequest();
        geminiRequest.content = geminiContent;

        return geminiRequest;
    }

    mapGeminiEmbeddingResponseToDto(
        geminiResponse: GeminiEmbeddingsResponse,
    ): number[] {
        return geminiResponse.embedding.values ?? [];
    }
}
