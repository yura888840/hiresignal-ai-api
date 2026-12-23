import { Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import { PdfExtractor } from './pdf.extractor';
import { TxtExtractor } from './txt.extractor';
import { DocxExtractor } from './docx.extractor';
import { UnsupportedFileFormatException } from '../../exceptions/types/unsupported-file-format.exception';
import { DocumentPart } from '../models/document-part.model';

@Injectable()
export class MultiformatExtractor {
    constructor(
        private readonly txtExtractor: TxtExtractor,
        private readonly pdfExtractor: PdfExtractor,
        private readonly docxExtractor: DocxExtractor,
    ) {}

    async extract(file: Express.Multer.File): Promise<DocumentPart[]> {
        switch (file.mimetype) {
            case 'text/plain': {
                return await this.txtExtractor.extract(
                    file.buffer,
                    file.originalname,
                );
            }

            case 'application/pdf': {
                const result = await this.pdfExtractor.extract(
                    file.buffer,
                    file.originalname,
                );
                return result;
            }

            case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
                const result = await this.docxExtractor.extract(
                    file.buffer,
                    file.originalname,
                );
                return result;
            }

            default:
                throw new UnsupportedFileFormatException(file.mimetype);
        }
    }
}
