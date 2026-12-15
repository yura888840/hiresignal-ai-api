import { Injectable } from '@nestjs/common';
// import { IngestDocumentDto } from './dto/ingest-document.dto';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { ChunkingService } from './chunking.service';
import { CleanService } from './clean.service';
// import { TxtExtractor } from './extractors/txt.extractor';
import { MultiformatExtractor } from './extractors/multiformat.extractor';

@Injectable()
export class IngestionService {
    constructor(
        private readonly storageService: VectorStorageService,
        // private readonly txtExtractor: TxtExtractor,
        private readonly chunkingService: ChunkingService,
        private readonly cleanService: CleanService,
        private readonly multiFormatExtractor: MultiformatExtractor,
    ) {}

    // async ingest(ingestDocumentDto: IngestDocumentDto): Promise<void> {
    //     await this.storageService.saveDocument(ingestDocumentDto.text);
    // }
    async ingest(file: Express.Multer.File): Promise<number> {
        // прочитать файл

        // проверить тип
        const text = await this.multiFormatExtractor.extract(file);
        // очистить файл от мусора (). -   отдельная ответственность ( CleanService )
        const cleanedText = await this.cleanService.clean(text);
        // разбить очищенный текст на чанки (например, по абзацам. Пока заглушка)
        // полученные чанки передать в sstorageService для сохранения в БД
        // const chunks = await this.chunkingService.chunksBySetntences(cleanedText);

        // роутер может быть, который выбирает метод чанкинга
        //const chunks = await this.chunkingService.chunkByPhargraphs(cleanedText);

        //const chunks = await this.chunkingService.chunkBySize(cleanedText);
        const chunks =
            await this.chunkingService.chunkBySizeWithOverlap(cleanedText);


        await this.storageService.saveChunks(chunks, {
            fileName: file.originalname,
            uploadedAt: new Date(),
        });

        return chunks.length;
    }

    // async ingestTxtFile(file: Express.Multer.File): Promise<number> {
    //     const text = await this.txtExtractor.extract(file.buffer);

    //     const cleanedText = this.cleanService.clean(text);

    //     const chunks = this.chunkingService.chunkBySizeWithOverlap(cleanedText);

    //     await this.storageService.saveChunks(chunks, {
    //         fileName: file.originalname,
    //         uploadedAt: new Date(),
    //     });

    //     return chunks.length;
    // }
}
