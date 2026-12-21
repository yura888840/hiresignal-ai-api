import { createServer, Server } from 'node:http';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { GeminiClient } from '../../../src/ai/clients/gemini.client';

describe('GeminiClient local HTTP integration', () => {
    let server: Server;
    let serverUrl: string;
    let client: GeminiClient;
    let observedRequest: {
        method?: string;
        url?: string;
        apiKey?: string | string[];
        body?: string;
    };

    beforeAll(async () => {
        server = createServer((request, response) => {
            let body = '';
            request.on('data', (chunk: Buffer | string) => {
                body += chunk.toString();
            });
            request.on('end', () => {
                observedRequest = {
                    method: request.method,
                    url: request.url,
                    apiKey: request.headers['x-goog-api-key'],
                    body,
                };
                response.writeHead(200, { 'content-type': 'application/json' });
                response.end(
                    JSON.stringify({
                        candidates: [
                            {
                                content: {
                                    parts: [{ text: 'synthetic reply' }],
                                },
                            },
                        ],
                    }),
                );
            });
        });

        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const address = server.address();
        if (address === null || typeof address === 'string') {
            throw new Error('Local Gemini stub did not bind to a TCP port');
        }
        serverUrl = `http://127.0.0.1:${address.port}`;

        const createAxiosInstance = axios.create.bind(axios);
        jest.spyOn(axios, 'create').mockImplementation((config) => {
            if (!config?.baseURL) {
                throw new Error('Gemini client did not configure a base URL');
            }
            return createAxiosInstance({
                ...config,
                baseURL: `${serverUrl}${new URL(config.baseURL).pathname}`,
            });
        });

        const module = await Test.createTestingModule({
            providers: [
                GeminiClient,
                {
                    provide: ConfigService,
                    useValue: {
                        getOrThrow: (key: string) => {
                            if (key === 'GEMINI_GENERATION_MODEL') {
                                return 'synthetic-model';
                            }
                            if (key === 'GEMINI_EMBEDDING_MODEL') {
                                return 'synthetic-embedding-model';
                            }
                            if (key === 'GEMINI_API_KEY') {
                                return 'local-test-key';
                            }
                            throw new Error(`Unexpected config key: ${key}`);
                        },
                    },
                },
            ],
        }).compile();
        client = module.get(GeminiClient);
    });

    afterAll(async () => {
        jest.restoreAllMocks();
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });
    });

    it('sends and parses a request through Axios using only the local stub', async () => {
        const request = {
            contents: [{ parts: [{ text: 'synthetic prompt' }] }],
        };

        await expect(client.generateContent(request)).resolves.toEqual({
            candidates: [{ content: { parts: [{ text: 'synthetic reply' }] } }],
        });
        expect(observedRequest).toEqual({
            method: 'POST',
            url: '/v1beta/models/synthetic-model:generateContent',
            apiKey: 'local-test-key',
            body: JSON.stringify(request),
        });
    });
});
