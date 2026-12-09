import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service';
import { VectorStorageModule } from '../vector-storage/vector-storage.module';
import { CleanService } from './clean.service';
import { TxtExtractor } from './extractors/txt.extractor';
import { ChunkingService } from './chunking.service';

@Module({
  controllers: [IngestionController],
  providers: [IngestionService, CleanService, TxtExtractor, ChunkingService],
  imports: [VectorStorageModule],
})
export class IngestionModule {}
