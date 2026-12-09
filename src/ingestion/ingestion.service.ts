import { Injectable } from '@nestjs/common';
import { IngestDocumentDto } from './dto/ingest-document.dto';
import { VectorStorageService } from '../vector-storage/vector-storage.service';

@Injectable()
export class IngestionService {
  constructor(private readonly storageService: VectorStorageService) {}
  async ingest(ingestDocumentDto: IngestDocumentDto): Promise<void> {
    await this.storageService.saveDocument(ingestDocumentDto.text);
  }
}
