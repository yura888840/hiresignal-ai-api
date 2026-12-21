import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { GeminiClient } from './gemini.client';

describe('GeminiClient', () => {
    let client: GeminiClient;
    let post: jest.SpyInstance;
    let getOrThrow: jest.Mock;
    let create: jest.SpyInstance;

    beforeEach(async () => {
        const httpClient = jest.createMockFromModule<{ default: typeof axios }>(
            'axios',
        ).default;
        post = jest.spyOn(httpClient, 'post');
        getOrThrow = jest.fn((key: string) => {
            if (key === 'GEMINI_GENERATION_MODEL') return 'test-model';
            if (key === 'GEMINI_EMBEDDING_MODEL') return 'test-embedding-model';
            if (key === 'GEMINI_API_KEY') return 'test-key';
            throw new Error(`Unexpected config key: ${key}`);
        });
        create = jest.spyOn(axios, 'create').mockReturnValue(httpClient);

        const module = await Test.createTestingModule({
            providers: [
                GeminiClient,
                {
                    provide: ConfigService,
                    useValue: { getOrThrow, get: jest.fn() },
                },
            ],
        }).compile();
        client = module.get(GeminiClient);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('loads the API key and both model configurations', () => {
        expect(getOrThrow).toHaveBeenCalledWith('GEMINI_GENERATION_MODEL');
        expect(getOrThrow).toHaveBeenCalledWith('GEMINI_EMBEDDING_MODEL');
        expect(getOrThrow).toHaveBeenCalledWith('GEMINI_API_KEY');
    });

    it('posts generation requests using the configured generation model', async () => {
        const request = { contents: [{ parts: [{ text: 'Hello' }] }] };
        const response = {
            candidates: [{ content: { parts: [{ text: 'Hi' }] } }],
        };
        post.mockResolvedValue({ data: response });

        await expect(client.generateContent(request)).resolves.toBe(response);
        expect(create).toHaveBeenCalledWith({
            baseURL:
                'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent',
            timeout: 10000,
            headers: { 'x-goog-api-key': 'test-key' },
        });
        expect(post).toHaveBeenCalledTimes(1);
        expect(post).toHaveBeenCalledWith('', request);
    });

    it('posts embedding requests using the configured embedding model', async () => {
        const request = {
            model: 'models/gemini-embedding-001',
            content: { parts: [{ text: 'Hello' }] },
        };
        const response = { embedding: [{ values: [0.1, 0.2] }] };
        post.mockResolvedValue({ data: response });

        await expect(client.getEmbedding(request)).resolves.toBe(response);
        expect(create).toHaveBeenCalledWith({
            baseURL:
                'https://generativelanguage.googleapis.com/v1beta/models/test-embedding-model:embedContent',
            timeout: 10000,
            headers: { 'x-goog-api-key': 'test-key' },
        });
        expect(post).toHaveBeenCalledWith('', request);
    });
});
