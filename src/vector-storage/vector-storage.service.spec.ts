import { QdrantVectorStore } from '@langchain/qdrant';
import { Test } from '@nestjs/testing';
import { VectorStorageService } from './vector-storage.service';

describe('VectorStorageService', () => {
    let service: VectorStorageService;
    let addDocuments: jest.MockedFunction<QdrantVectorStore['addDocuments']>;

    beforeEach(async () => {
        addDocuments = jest.fn().mockResolvedValue(undefined);
        const module = await Test.createTestingModule({
            providers: [
                VectorStorageService,
                { provide: QdrantVectorStore, useValue: { addDocuments } },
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

    it('saves each chunk as a document with the provided metadata', async () => {
        const metadata = {
            fileName: 'resume.pdf',
            uploadedAt: new Date('2026-12-15T12:00:00Z'),
        };

        await service.saveChunks(['first chunk', 'second chunk'], metadata);

        expect(addDocuments).toHaveBeenCalledTimes(1);
        expect(addDocuments).toHaveBeenCalledWith([
            expect.objectContaining({ pageContent: 'first chunk', metadata }),
            expect.objectContaining({ pageContent: 'second chunk', metadata }),
        ]);
    });

    it.each(['document', 'chunks'])(
        'propagates vector store failures when saving %s',
        async (operation) => {
            const error = new Error('vector store unavailable');
            addDocuments.mockRejectedValue(error);

            const result =
                operation === 'document'
                    ? service.saveDocument('text')
                    : service.saveChunks(['text']);

            await expect(result).rejects.toBe(error);
        },
    );
});
