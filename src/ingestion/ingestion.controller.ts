import {
    Controller,
    Post,
    UseInterceptors,
    UploadedFile,
} from '@nestjs/common';
import { UploadDocumentResponseDto } from './dto/upload-document-response.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { IngestionService } from './ingestion.service';
import 'multer';
import { ApiBody, ApiConsumes, ApiCreatedResponse } from '@nestjs/swagger';

@Controller('ingestion')
export class IngestionController {
    constructor(private readonly ingestionService: IngestionService) {}

    @Post('upload')
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            required: ['file'],
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @ApiCreatedResponse({ type: UploadDocumentResponseDto })
    async upload_document(
        @UploadedFile() file: Express.Multer.File,
    ): Promise<UploadDocumentResponseDto> {
        const chunksCreated = await this.ingestionService.ingest(file);

        return new UploadDocumentResponseDto(chunksCreated);
    }
}
