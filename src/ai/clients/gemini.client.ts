import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { GeminiRequest } from '../models/gemini/gemini-request.model';
import { GeminiResponse } from '../models/gemini/gemini-response.model';

@Injectable()
export class GeminiClient {
  private httpClient: axios.AxiosInstance;

  constructor(private configService: ConfigService) {
    const geminiBaseUrl = this.buildGeminiBaseUrl(
      this.configService.getOrThrow('GEMINI_GENERATION_MODEL'),
    );
    const geminiApiKey = this.configService.getOrThrow('GEMINI_API_KEY');

    this.httpClient = axios.create({
      baseURL: geminiBaseUrl,
      timeout: 10000,
      headers: {
        'x-goog-api-key': `${geminiApiKey}`,
      },
    });
  }

  async generateContent(geminiRequest: GeminiRequest): Promise<GeminiResponse> {
    return (await this.httpClient.post<GeminiResponse>('', geminiRequest)).data;
  }

  private buildGeminiBaseUrl(model: string): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  }
}
