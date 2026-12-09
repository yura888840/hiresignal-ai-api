import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service'; 
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { QdrantVectorStore } from '@langchain/qdrant';

@Module({
    controllers: [IngestionController],
    providers: [IngestionService, VectorStorageService, QdrantVectorStore],
})
export class IngestionModule {}