import { Injectable } from '@nestjs/common';
import { IngestDocumentDto } from './dto/ingest-document.dto';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
import { TxtExtractor } from './extractors/txt.extractor';

@Injectable()
export class IngestionService {
    constructor(
        private readonly storageService: VectorStorageService,
        private readonly txtExtractor: TxtExtractor,
        private readonly chunkingService: ChunkingService,
        private readonly cleanService: CleanService, 
    ) { }

    async ingest(ingestDocumentDto: IngestDocumentDto): Promise<void> {
        await this.storageService.saveDocument(ingestDocumentDto.text);
    }

    async ingestTxtFile(file: Express.Multer.File): Promise<void> {
        const text = await this.txtExtractor.extract(file.buffer);

        const cleanedText = this.cleanService.clean(text);

        const chunks = this.chunkingService.getChunks(cleanedText);

        await this.storageService.saveChunks(chunks, {
            fileName: file.originalname,
            uploadedAt: new Date()
        });
    }
}
