import { Injectable } from '@nestjs/common';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
import { MultiformatExtractor } from './extractors/multiformat.extractor';
import { DocumentChunk } from './models/document-chunk.model';

@Injectable()
export class IngestionService {
    constructor(
        private readonly storageService: VectorStorageService,
        private readonly chunkingService: ChunkingService,
        private readonly cleanService: CleanService,
        private readonly multiFormatExtractor: MultiformatExtractor,
    ) {}

    async ingest(file: Express.Multer.File): Promise<number> {
        const texts = await this.multiFormatExtractor.extract(file);
        this.cleanService.cleanTexts(texts);

        const chunks: DocumentChunk[] =
            this.chunkingService.chunkBySizeWithOverlap(texts);

        await this.storageService.saveChunks(chunks, {
            fileName: file.originalname,
            uploadedAt: new Date(),
        });

        return chunks.length;
    }
}
