import { Test } from '@nestjs/testing';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
import { IngestionService } from './ingestion.service';
import { MultiformatExtractor } from './extractors/multiformat.extractor';
import { DocumentPart } from './models/document-part.model';
import { DocumentChunk } from './models/document-chunk.model';
import { SourceMetadata } from './models/source-metadata.model';
import { ConfigService } from '@nestjs/config';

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
        const source = new SourceMetadata('resume.pdf', 3);
        const extractedTexts = [new DocumentPart('first page', source)];
        const chunks = [new DocumentChunk('first chunk', source)];
        extract.mockResolvedValue(extractedTexts);
        cleanTexts.mockImplementation((parts) => {
            parts[0].content = 'cleaned first page';
        });
        chunkBySizeWithOverlap.mockReturnValue(chunks);

        await expect(service.ingest(file)).resolves.toBe(chunks.length);

        expect(extract).toHaveBeenCalledWith(file);
        expect(cleanTexts).toHaveBeenCalledWith(extractedTexts);
        expect(chunkBySizeWithOverlap).toHaveBeenCalledWith(extractedTexts);
        expect(extractedTexts[0]).toEqual({
            content: 'cleaned first page',
            sourceMetadata: source,
        });
        expect(saveChunks).toHaveBeenCalledTimes(1);
        expect(saveChunks).toHaveBeenCalledWith(chunks, {
            fileName: 'resume.pdf',
            uploadedAt: expect.any(Date),
        });
    });

    it('propagates storage errors', async () => {
        const file = { originalname: 'resume.txt' } as Express.Multer.File;
        const error = new Error('storage unavailable');
        extract.mockResolvedValue([]);
        chunkBySizeWithOverlap.mockReturnValue([]);
        saveChunks.mockRejectedValue(error);

        await expect(service.ingest(file)).rejects.toBe(error);
    });

    it('carries real source metadata through cleaning and multi-chunk pages', async () => {
        const file = { originalname: 'upload.pdf' } as Express.Multer.File;
        extract.mockResolvedValue([
            new DocumentPart(
                '-- 2 of 9 --',
                new SourceMetadata('original.pdf', 2),
            ),
            new DocumentPart(
                'one two three four five -- 9 of 9 --',
                new SourceMetadata('original.pdf', 9),
            ),
        ]);
        const actualChunking = new ChunkingService({
            get: (key: string) => (key === 'CHUNK_SIZE_IN_WORDS' ? '4' : '2'),
        } as ConfigService);
        const actualService = new IngestionService(
            storageService as unknown as VectorStorageService,
            actualChunking,
            new CleanService(),
            multiFormatExtractor as unknown as MultiformatExtractor,
        );
        await expect(actualService.ingest(file)).resolves.toBe(3);
        expect(saveChunks).toHaveBeenCalledWith(
            [
                new DocumentChunk(
                    'one two three four',
                    new SourceMetadata('original.pdf', 9),
                ),
                new DocumentChunk(
                    'three four five',
                    new SourceMetadata('original.pdf', 9),
                ),
                new DocumentChunk(
                    'five',
                    new SourceMetadata('original.pdf', 9),
                ),
            ],
            { fileName: 'upload.pdf', uploadedAt: expect.any(Date) },
        );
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
