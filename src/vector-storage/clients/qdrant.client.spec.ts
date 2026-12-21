import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { QdrantClient } from './qdrant.client';

describe('QdrantClient', () => {
    let client: QdrantClient;
    let post: jest.SpyInstance;
    let getOrThrow: jest.Mock;
    let create: jest.SpyInstance;

    beforeEach(async () => {
        const httpClient = jest.createMockFromModule<{ default: typeof axios }>(
            'axios',
        ).default;
        post = jest.spyOn(httpClient, 'post');
        getOrThrow = jest.fn((key: string) => {
            if (key === 'QDRANT_URL') return 'http://qdrant.test:6333';
            if (key === 'KNOWLEDGE_DB_COLLECTION_NAME') {
                return 'knowledge base';
            }
            if (key === 'TOP_K_VALUE') return '4';
            throw new Error(`Unexpected config key: ${key}`);
        });
        create = jest.spyOn(axios, 'create').mockReturnValue(httpClient);

        const module = await Test.createTestingModule({
            providers: [
                QdrantClient,
                {
                    provide: ConfigService,
                    useValue: { getOrThrow },
                },
            ],
        }).compile();
        client = module.get(QdrantClient);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('configures Axios with the configured Qdrant URL and reads search settings', () => {
        expect(create).toHaveBeenCalledWith({
            baseURL: 'http://qdrant.test:6333',
            timeout: 10000,
        });
        expect(getOrThrow).toHaveBeenCalledWith('QDRANT_URL');
        expect(getOrThrow).toHaveBeenCalledWith(
            'KNOWLEDGE_DB_COLLECTION_NAME',
        );
        expect(getOrThrow).toHaveBeenCalledWith('TOP_K_VALUE');
    });

    it('sends the configured collection, limit, vector, and payload request', async () => {
        post.mockResolvedValue({ data: { result: { points: [] } } });

        await expect(
            client.searchSimilar([0.1, -0.25, 0.9]),
        ).resolves.toEqual({
            chunks: [],
        });
        expect(post).toHaveBeenCalledWith(
            '/collections/knowledge%20base/points/query',
            {
                query: [0.1, -0.25, 0.9],
                limit: 4,
                with_payload: ['content'],
                with_vector: false,
            },
        );
    });

    it('maps scored text results in Qdrant order', async () => {
        post.mockResolvedValue({
            data: {
                result: {
                    points: [
                        { payload: { content: 'first chunk' }, score: 0.91 },
                        { payload: { content: 'second chunk' }, score: 0.72 },
                    ],
                },
            },
        });

        await expect(client.searchSimilar([1, 2])).resolves.toEqual({
            chunks: [
                { chunk: 'first chunk', score: 0.91 },
                { chunk: 'second chunk', score: 0.72 },
            ],
        });
    });

    it('returns an empty chunks list when Qdrant returns no points', async () => {
        post.mockResolvedValue({ data: { result: { points: [] } } });

        await expect(client.searchSimilar([1])).resolves.toEqual({
            chunks: [],
        });
    });

    it('propagates HTTP errors', async () => {
        const error = new Error('Qdrant unavailable');
        post.mockRejectedValue(error);

        await expect(client.searchSimilar([1])).rejects.toBe(error);
    });

    it.each([
        ['missing result', { result: undefined }],
        ['non-object result', { result: null }],
        ['missing points', { result: {} }],
        ['non-array points', { result: { points: {} } }],
    ])('rejects a malformed Qdrant response with %s', async (_label, data) => {
        post.mockResolvedValue({ data });

        await expect(client.searchSimilar([1])).rejects.toThrow(
            'Malformed Qdrant response: expected result.points',
        );
    });
});
