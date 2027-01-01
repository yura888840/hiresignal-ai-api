import {
    Controller,
    Post,
    UseInterceptors,
    UploadedFile,
    ParseFilePipe,
} from '@nestjs/common';
import { UploadDocumentResponseDto } from './dto/upload-document-response.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { IngestionService } from './ingestion.service';
import 'multer';
import { Roles } from '../auth/types/auth.decorators';
import { UserRole } from '../users/enums/user-role.enum';
import { ApiBody, ApiConsumes, ApiCreatedResponse } from '@nestjs/swagger';

@Controller('ingestion')
export class IngestionController {
    constructor(private readonly ingestionService: IngestionService) {}

    @Post('upload')
    @Roles(UserRole.ADMIN)
    @UseInterceptors(
        FileInterceptor('file', {
            limits: {
                fileSize: 10 * 1024 * 1024,
            },
        }),
    )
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
        @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
    ): Promise<UploadDocumentResponseDto> {
        const chunksCreated = await this.ingestionService.ingest(file);

        return new UploadDocumentResponseDto(chunksCreated);
    }
}
