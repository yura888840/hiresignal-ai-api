import {
    Controller,
    Post,
    Body,
    UseInterceptors,
    UploadedFile,
} from '@nestjs/common';
import { UploadDocumentResponseDto } from './dto/upload-document-response.dto';
import { UnsupportedFileTypeException } from '../exceptions/types/unsupported-file-type';
import { FileInterceptor } from '@nestjs/platform-express';
import { IngestDocumentDto } from './dto/ingest-document.dto';
import { IngestionService } from './ingestion.service';
import 'multer';
import { ApiBody, ApiConsumes, ApiCreatedResponse } from '@nestjs/swagger';

@Controller('ingestion')
export class IngestionController {
    constructor(private readonly ingestionService: IngestionService) {}
    // @Post()
    // async upload(
    //     @Body()
    //     ingestDocumentDto: IngestDocumentDto,
    // ): Promise<void> {
    //     await this.service.ingest(ingestDocumentDto);
    // }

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
        // if (file.mimetype !== 'text/plain') {
        //     throw new UnsupportedFileTypeException(
        //         'Only txt files are supported',
        //     );
        // }

        //const chunksCreated = await this.service.ingestTxtFile(file);
        const chunksCreated = await this.ingestionService.ingest(file);

        return new UploadDocumentResponseDto(chunksCreated);
    }
}
