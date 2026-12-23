import { QdrantVectorStore } from '@langchain/qdrant';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { Document } from 'langchain';
import { QdrantClient as ScoredQdrantClient } from './clients/qdrant.client';
import { VectorStorageService } from './vector-storage.service';
import { DocumentChunk } from '../ingestion/models/document-chunk.model';
import { SourceMetadata } from '../ingestion/models/source-metadata.model';

describe('VectorStorageService', () => {
    let service: VectorStorageService;
    let addDocuments: jest.MockedFunction<QdrantVectorStore['addDocuments']>;
    let similaritySearch: jest.MockedFunction<
        QdrantVectorStore['similaritySearch']
    >;
    let scoredSearchSimilar: jest.MockedFunction<
        ScoredQdrantClient['searchSimilar']
    >;
    let getOrThrow: jest.Mock;

    beforeEach(async () => {
        addDocuments = jest.fn().mockResolvedValue(undefined);
        similaritySearch = jest.fn();
        scoredSearchSimilar = jest.fn(async (_embedding: number[]) => ({
            chunks: [],
        }));
        getOrThrow = jest.fn().mockReturnValue('3');
        const module = await Test.createTestingModule({
            providers: [
                VectorStorageService,
                {
                    provide: QdrantVectorStore,
                    useValue: { addDocuments, similaritySearch },
                },
                {
                    provide: ConfigService,
                    useValue: { getOrThrow },
                },
                {
                    provide: ScoredQdrantClient,
                    useValue: { searchSimilar: scoredSearchSimilar },
                },
            ],
        }).compile();

        service = module.get(VectorStorageService);
    });

    it('saves text as a document', async () => {
        await service.saveDocument('document text');

        expect(addDocuments).toHaveBeenCalledTimes(1);
        expect(addDocuments).toHaveBeenCalledWith([
            expect.objectContaining({
                pageContent: 'document text',
                metadata: {},
            }),
        ]);
    });

    it('lets caller metadata override source metadata', async () => {
        const chunks = [
            new DocumentChunk(
                'first chunk',
                new SourceMetadata('resume.pdf', 8),
            ),
            new DocumentChunk('second chunk', new SourceMetadata('notes.txt')),
        ];

        await service.saveChunks(chunks, {
            batch: 'upload',
            page: 99,
            pageNumber: 99,
            documentName: 'override',
            docTitle: 'custom title',
        });

        expect(addDocuments).toHaveBeenCalledTimes(1);
        expect(addDocuments).toHaveBeenCalledWith([
            expect.objectContaining({
                pageContent: 'first chunk',
                metadata: {
                    batch: 'upload',
                    documentName: 'override',
                    pageNumber: 99,
                    docTitle: 'custom title',
                    page: 99,
                },
            }),
            expect.objectContaining({
                pageContent: 'second chunk',
                metadata: {
                    batch: 'upload',
                    documentName: 'override',
                    pageNumber: 99,
                    docTitle: 'custom title',
                    page: 99,
                },
            }),
        ]);
    });

    it('includes a defined page number and omits an undefined page number', async () => {
        await service.saveChunks(
            [
                new DocumentChunk('first', new SourceMetadata('resume.pdf', 0)),
                new DocumentChunk('second', new SourceMetadata('notes.txt')),
            ],
            { batch: 'upload' },
        );

        expect(addDocuments).toHaveBeenCalledWith([
            expect.objectContaining({
                pageContent: 'first',
                metadata: {
                    docTitle: 'resume.pdf',
                    pageNumber: 0,
                    batch: 'upload',
                },
            }),
            expect.objectContaining({
                pageContent: 'second',
                metadata: { docTitle: 'notes.txt', batch: 'upload' },
            }),
        ]);
    });

    it('searches with the configured limit and returns document texts in order', async () => {
        similaritySearch.mockResolvedValue([
            new Document({ pageContent: 'first result', metadata: { id: 1 } }),
            new Document({ pageContent: 'second result', metadata: { id: 2 } }),
        ]);

        await expect(
            service.getRelevantChunks('search query'),
        ).resolves.toEqual(['first result', 'second result']);
        expect(getOrThrow).toHaveBeenCalledWith('TOP_K_VALUE');
        expect(similaritySearch).toHaveBeenCalledTimes(1);
        expect(similaritySearch).toHaveBeenCalledWith('search query', 3);
    });

    it('returns an empty list when the search finds no documents', async () => {
        similaritySearch.mockResolvedValue([]);

        await expect(service.getRelevantChunks('no matches')).resolves.toEqual(
            [],
        );
    });

    it('propagates similarity search errors', async () => {
        const error = new Error('search unavailable');
        similaritySearch.mockRejectedValue(error);

        await expect(service.getRelevantChunks('search query')).rejects.toBe(
            error,
        );
    });

    it('returns chunk texts from the Qdrant client', async () => {
        const chunks = [
            { chunk: 'first result', score: 0.91 },
            { chunk: 'second result', score: 0.72 },
        ];
        scoredSearchSimilar.mockResolvedValue({ chunks });

        await expect(service.searchSimilar([0.1, -0.25])).resolves.toEqual([
            'first result',
            'second result',
        ]);
        expect(scoredSearchSimilar).toHaveBeenCalledWith([0.1, -0.25]);
    });

    it.each(['document', 'chunks'])(
        'propagates vector store failures when saving %s',
        async (operation) => {
            const error = new Error('vector store unavailable');
            addDocuments.mockRejectedValue(error);

            const result =
                operation === 'document'
                    ? service.saveDocument('text')
                    : service.saveChunks([
                          new DocumentChunk(
                              'text',
                              new SourceMetadata('resume.txt'),
                          ),
                      ]);

            await expect(result).rejects.toBe(error);
        },
    );
});
