import { Test } from '@nestjs/testing';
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
    let cleanService: jest.Mocked<Pick<CleanService, 'clean'>>;
    let multiFormatExtractor: jest.Mocked<
        Pick<MultiformatExtractor, 'extract'>
    >;
    let saveChunks: jest.MockedFunction<VectorStorageService['saveChunks']>;
    let chunkBySizeWithOverlap: jest.MockedFunction<
        ChunkingService['chunkBySizeWithOverlap']
    >;
    let clean: jest.MockedFunction<CleanService['clean']>;
    let extract: jest.MockedFunction<MultiformatExtractor['extract']>;

    beforeEach(async () => {
        saveChunks = jest.fn().mockResolvedValue(undefined);
        chunkBySizeWithOverlap = jest.fn();
        clean = jest.fn();
        extract = jest.fn();
        storageService = {
            saveChunks,
        };
        chunkingService = {
            chunkBySizeWithOverlap,
        };
        cleanService = {
            clean,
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
        const chunks = ['first chunk', 'second chunk'];
        extract.mockResolvedValue('extracted text');
        clean.mockResolvedValue('cleaned text');
        chunkBySizeWithOverlap.mockReturnValue(chunks);

        await expect(service.ingest(file)).resolves.toBe(chunks.length);

        expect(extract).toHaveBeenCalledWith(file);
        expect(clean).toHaveBeenCalledWith('extracted text');
        expect(chunkBySizeWithOverlap).toHaveBeenCalledWith('cleaned text');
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

        expect(clean).not.toHaveBeenCalled();
        expect(chunkBySizeWithOverlap).not.toHaveBeenCalled();
        expect(saveChunks).not.toHaveBeenCalled();
    });
});
