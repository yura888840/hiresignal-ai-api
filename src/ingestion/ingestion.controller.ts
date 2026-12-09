import { Controller, Post, Body } from '@nestjs/common';
import { IngestDocumentDto } from './dto/ingest-document.dto';
import { IngestionService } from './ingestion.service';

@Controller('ingestion')
export class IngestionController {
  constructor(private readonly service: IngestionService) {}
  @Post()
  async upload(
    @Body()
    ingestDocumentDto: IngestDocumentDto,
  ): Promise<void> {
    await this.service.ingest(ingestDocumentDto);
  }
}
