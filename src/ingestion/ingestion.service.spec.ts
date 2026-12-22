import { Test } from '@nestjs/testing';
import { Document } from 'langchain';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
import { IngestionService } from './ingestion.service';
import { MultiformatExtractor } from './extractors/multiformat.extractor';

describe('IngestionService', () => {
    let service: IngestionService;
    let storageService: jest.Mocked<Pick<VectorStorageService, 'saveChunks'>>;
    let chunkingService: jest.Mocked<
        Pick<ChunkingService, 'chunkBySizeWithOverlap'>
    >;
    let cleanService: jest.Mocked<Pick<CleanService, 'cleanTexts'>>;
    let multiFormatExtractor: jest.Mocked<
        Pick<MultiformatExtractor, 'extract'>
    >;
    let saveChunks: jest.MockedFunction<VectorStorageService['saveChunks']>;
    let chunkBySizeWithOverlap: jest.MockedFunction<
        ChunkingService['chunkBySizeWithOverlap']
    >;
    let cleanTexts: jest.MockedFunction<CleanService['cleanTexts']>;
    let extract: jest.MockedFunction<MultiformatExtractor['extract']>;

    beforeEach(async () => {
        saveChunks = jest.fn().mockResolvedValue(undefined);
        chunkBySizeWithOverlap = jest.fn();
        cleanTexts = jest.fn();
        extract = jest.fn();
        storageService = {
            saveChunks,
        };
        chunkingService = {
            chunkBySizeWithOverlap,
        };
        cleanService = {
            cleanTexts,
        };
        multiFormatExtractor = {
            extract,
        };

        const module = await Test.createTestingModule({
            providers: [
                IngestionService,
                { provide: VectorStorageService, useValue: storageService },
                { provide: ChunkingService, useValue: chunkingService },
                { provide: CleanService, useValue: cleanService },
                {
                    provide: MultiformatExtractor,
                    useValue: multiFormatExtractor,
                },
            ],
        }).compile();
        service = module.get(IngestionService);
    });

    it('extracts, cleans, chunks, and saves an uploaded file', async () => {
        const file = {
            originalname: 'resume.pdf',
            mimetype: 'application/pdf',
            buffer: Buffer.from('raw file content'),
        } as Express.Multer.File;
        const extractedTexts = ['first page', 'second page'];
        const cleanedTexts = ['cleaned first page', 'cleaned second page'];
        const chunks = [
            new Document({
                pageContent: 'first chunk',
                metadata: { docTitle: 'resume.pdf', page: 1 },
            }),
            new Document({
                pageContent: 'second chunk',
                metadata: { docTitle: 'resume.pdf', page: 2 },
            }),
        ];
        extract.mockResolvedValue(extractedTexts);
        cleanTexts.mockReturnValue(cleanedTexts);
        chunkBySizeWithOverlap.mockReturnValue(chunks);

        await expect(service.ingest(file)).resolves.toBe(chunks.length);

        expect(extract).toHaveBeenCalledWith(file);
        expect(cleanTexts).toHaveBeenCalledWith(extractedTexts);
        expect(chunkBySizeWithOverlap).toHaveBeenCalledWith(
            cleanedTexts,
            'resume.pdf',
        );
        expect(saveChunks).toHaveBeenCalledTimes(1);
        expect(saveChunks).toHaveBeenCalledWith(chunks, {
            fileName: 'resume.pdf',
            uploadedAt: expect.any(Date),
        });
    });

    it('propagates extraction errors without continuing the ingestion pipeline', async () => {
        const file = {
            originalname: 'resume.pdf',
            mimetype: 'application/pdf',
            buffer: Buffer.from('raw file content'),
        } as Express.Multer.File;
        const error = new Error('Unable to extract file');
        extract.mockRejectedValue(error);

        await expect(service.ingest(file)).rejects.toBe(error);

        expect(cleanTexts).not.toHaveBeenCalled();
        expect(chunkBySizeWithOverlap).not.toHaveBeenCalled();
        expect(saveChunks).not.toHaveBeenCalled();
    });
});
