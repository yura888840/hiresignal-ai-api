import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { GeminiRequest } from '../models/gemini/gemini-request.model';
import { GeminiResponse } from '../models/gemini/gemini-response.model';
import { GeminiEmbeddingsResponse } from '../models/gemini/gemini-embeddings-response.model';
import { GeminiEmbeddingRequest } from '../models/gemini/gemini-embeddings-request.model';

@Injectable()
export class GeminiClient {
    private readonly apiKey: string;
    private readonly models: {
        generateContent: string;
        embedContent: string;
    };
    private readonly baseUrl = 'https://generativelanguage.googleapis.com';

    constructor(private configService: ConfigService) {
        this.apiKey = this.configService.getOrThrow('GEMINI_API_KEY');

        this.models = {
            generateContent: this.configService.getOrThrow(
                'GEMINI_GENERATION_MODEL',
            ),
            embedContent: this.configService.getOrThrow(
                'GEMINI_EMBEDDING_MODEL',
            ),
        };
    }

    async generateContent(
        geminiRequest: GeminiRequest,
    ): Promise<GeminiResponse> {
        const httpClient = this.buildHttpClient('generateContent');
        return (await httpClient.post('', geminiRequest)).data;
    }

    async getEmbedding(
        embeddingRequest: GeminiEmbeddingRequest,
    ): Promise<GeminiEmbeddingsResponse> {
        const httpClient = this.buildHttpClient('embedContent');
        return (await httpClient.post('', embeddingRequest)).data;
    }

    private buildHttpClient(
        type: 'generateContent' | 'embedContent',
    ): axios.AxiosInstance {
        const geminiUrl = this.buildGeminiBaseUrl(this.models[type], type);

        return axios.create({
            baseURL: geminiUrl,
            timeout: 10000,
            headers: {
                'x-goog-api-key': `${this.apiKey}`,
            },
        });
    }

    private buildGeminiBaseUrl(model: string, whatToGenerate: string): string {
        return `${this.baseUrl}/v1beta/models/${model}:${whatToGenerate}`;
    }
}
