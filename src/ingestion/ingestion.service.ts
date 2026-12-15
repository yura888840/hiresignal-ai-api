import { Injectable } from '@nestjs/common';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
import { MultiformatExtractor } from './extractors/multiformat.extractor';

@Injectable()
export class IngestionService {
    constructor(
        private readonly storageService: VectorStorageService,
        private readonly chunkingService: ChunkingService,
        private readonly cleanService: CleanService,
        private readonly multiFormatExtractor: MultiformatExtractor,
    ) {}

    async ingest(file: Express.Multer.File): Promise<number> {
        const text = await this.multiFormatExtractor.extract(file);
        const cleanedText = await this.cleanService.clean(text);
        const chunks =
            await this.chunkingService.chunkBySizeWithOverlap(cleanedText);


        await this.storageService.saveChunks(chunks, {
            fileName: file.originalname,
            uploadedAt: new Date(),
        });

        return chunks.length;
    }
}
