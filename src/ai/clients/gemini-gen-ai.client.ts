import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GeminiGenAiClient {
    private readonly ai: GoogleGenAI;
    private readonly generationModel: string;

    constructor(private readonly configService: ConfigService) {
        this.ai = new GoogleGenAI({
            apiKey: this.configService.getOrThrow('GEMINI_API_KEY'),
        });

        this.generationModel = this.configService.getOrThrow(
            'GEMINI_GENERATION_MODEL',
        );
    }
    async generateContent(request: string): Promise<string> {
        const response = await this.ai.models.generateContent({
            model: this.generationModel,
            contents: request,
        });

        if (!response.text) {
            throw new Error('Could not receive Gemini AI response');
        }

        return response.text;
    }
}
