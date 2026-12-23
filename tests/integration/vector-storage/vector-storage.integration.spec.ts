import { createServer, Server } from 'node:http';
import { QdrantClient } from '@qdrant/js-client-rest';
import { Embeddings } from '@langchain/core/embeddings';
import { QdrantVectorStore } from '@langchain/qdrant';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DocumentChunk } from '../../../src/ingestion/models/document-chunk.model';
import { SourceMetadata } from '../../../src/ingestion/models/source-metadata.model';
import { QdrantClient as ScoredQdrantClient } from '../../../src/vector-storage/clients/qdrant.client';
import { VectorStorageService } from '../../../src/vector-storage/vector-storage.service';

interface StoredPoint {
    id: string | number;
    vector: number[];
    payload: Record<string, unknown>;
}

interface QdrantRequestBody {
    points?: StoredPoint[];
    limit?: number;
}

interface ObservedRequest {
    method: string;
    url: string;
    body: string;
}

class SyntheticEmbeddings extends Embeddings {
    async embedDocuments(documents: string[]): Promise<number[][]> {
        return documents.map((text) => [text.length, text.split(' ').length]);
    }

    async embedQuery(text: string): Promise<number[]> {
        return [text.length, text.split(' ').length];
    }
}

describe('VectorStorageService local Qdrant HTTP integration', () => {
    const collectionName = 'local-synthetic-collection';
    const storedPoints: StoredPoint[] = [];
    const observedRequests: ObservedRequest[] = [];
    let collectionCreated = false;
    let server: Server;
    let serverUrl: string;
    let service: VectorStorageService;

    beforeAll(async () => {
        server = createServer((request, response) => {
            let body = '';
            request.on('data', (chunk: Buffer | string) => {
                body += chunk.toString();
            });
            request.on('end', () => {
                const url = request.url ?? '/';
                observedRequests.push({
                    method: request.method ?? '',
                    url,
                    body,
                });
                const path = url.split('?')[0];

                if (request.method === 'GET' && path === '/collections') {
                    sendJson(response, 200, {
                        collections: collectionCreated
                            ? [{ name: collectionName }]
                            : [],
                    });
                    return;
                }

                if (
                    request.method === 'PUT' &&
                    path === `/collections/${collectionName}`
                ) {
                    collectionCreated = true;
                    sendJson(response, 200, true);
                    return;
                }

                if (
                    request.method === 'PUT' &&
                    path === `/collections/${collectionName}/points`
                ) {
                    const parsedBody = parseQdrantRequestBody(body);
                    storedPoints.splice(
                        0,
                        storedPoints.length,
                        ...(parsedBody.points ?? []),
                    );
                    sendJson(response, 200, {
                        operation_id: 1,
                        status: 'completed',
                    });
                    return;
                }

                if (
                    request.method === 'POST' &&
                    path === `/collections/${collectionName}/points/query`
                ) {
                    const parsedBody = parseQdrantRequestBody(body);
                    const points = storedPoints
                        .slice(0, parsedBody.limit ?? storedPoints.length)
                        .map((point) => ({
                            id: point.id,
                            score: 0.9,
                            payload: point.payload,
                        }));
                    sendJson(response, 200, { points });
                    return;
                }

                sendJson(response, 404, { status: { error: 'Not found' } });
            });
        });

        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(0, '127.0.0.1', resolve);
        });
        const address = server.address();
        if (address === null || typeof address === 'string') {
            throw new Error('Local Qdrant stub did not bind to a TCP port');
        }
        serverUrl = `http://127.0.0.1:${address.port}`;

        const client = new QdrantClient({
            url: serverUrl,
            checkCompatibility: false,
        });
        const vectorStore = new QdrantVectorStore(new SyntheticEmbeddings({}), {
            client,
            collectionName,
        });
        const module = await Test.createTestingModule({
            providers: [
                VectorStorageService,
                { provide: QdrantVectorStore, useValue: vectorStore },
                {
                    provide: ScoredQdrantClient,
                    useValue: { searchSimilar: jest.fn() },
                },
                {
                    provide: ConfigService,
                    useValue: {
                        getOrThrow: (key: string) => {
                            if (key === 'TOP_K_VALUE') {
                                return '1';
                            }
                            throw new Error(`Unexpected config key: ${key}`);
                        },
                    },
                },
            ],
        }).compile();
        service = module.get(VectorStorageService);
    });

    afterAll(async () => {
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

    it('saves and searches synthetic chunks through the Qdrant SDK contract', async () => {
        const documents = [
            new DocumentChunk(
                'first synthetic chunk',
                new SourceMetadata('resume.pdf', 1),
            ),
            new DocumentChunk(
                'second synthetic chunk',
                new SourceMetadata('resume.pdf', 3),
            ),
        ];
        await service.saveChunks(documents);
        await expect(
            service.getRelevantChunks('synthetic query'),
        ).resolves.toEqual(['first synthetic chunk']);

        expect(
            observedRequests.map(({ method, url }) => `${method} ${url}`),
        ).toEqual(
            expect.arrayContaining([
                'GET /collections',
                `PUT /collections/${collectionName}`,
                `PUT /collections/${collectionName}/points?wait=true`,
                `POST /collections/${collectionName}/points/query`,
            ]),
        );
        const queryRequest = observedRequests.find(
            ({ method, url }) =>
                method === 'POST' &&
                url === `/collections/${collectionName}/points/query`,
        );
        if (queryRequest === undefined) {
            throw new Error('The local Qdrant stub did not receive a query');
        }
        expect(JSON.parse(queryRequest.body)).toEqual(
            expect.objectContaining({ limit: 1 }),
        );

        expect(storedPoints).toHaveLength(2);
        expect(storedPoints.map((point) => point.payload['metadata'])).toEqual([
            {
                docTitle: 'resume.pdf',
                pageNumber: 1,
            },
            {
                docTitle: 'resume.pdf',
                pageNumber: 3,
            },
        ]);
    });
});

function sendJson(
    response: import('node:http').ServerResponse,
    statusCode: number,
    body: unknown,
): void {
    response.writeHead(statusCode, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ result: body, status: 'ok', time: 0 }));
}

function parseQdrantRequestBody(body: string): QdrantRequestBody {
    const parsed: unknown = JSON.parse(body);
    if (!isRecord(parsed)) {
        throw new TypeError('Expected a Qdrant request object');
    }

    const limit = parsed['limit'];
    if (limit !== undefined && typeof limit !== 'number') {
        throw new TypeError('Expected Qdrant limit to be numeric');
    }
    const points = parsed['points'];
    if (points === undefined) {
        return { limit };
    }
    if (!Array.isArray(points) || !points.every(isStoredPoint)) {
        throw new TypeError('Expected Qdrant points to contain stored points');
    }
    return { limit, points };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStoredPoint(value: unknown): value is StoredPoint {
    return (
        isRecord(value) &&
        (typeof value['id'] === 'string' || typeof value['id'] === 'number') &&
        Array.isArray(value['vector']) &&
        value['vector'].every(
            (entry: unknown): entry is number => typeof entry === 'number',
        ) &&
        isRecord(value['payload'])
    );
}
