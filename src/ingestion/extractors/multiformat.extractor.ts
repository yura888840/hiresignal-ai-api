import { Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import { PdfExtractor } from './pdf.extractor';
import { TxtExtractor } from './txt.extractor';
import { DocxExtractor } from './docx.extractor';
import { UnsupportedFileFormatException } from '../../exceptions/types/unsupported-file-format.exception';

@Injectable()
export class MultiformatExtractor {
    constructor(
        private readonly txtExtractor: TxtExtractor,
        private readonly pdfExtractor: PdfExtractor,
        private readonly docxExtractor: DocxExtractor,
    ) {}

    async extract(file: Express.Multer.File): Promise<string[]> {
        switch (file.mimetype) {
            case 'text/plain': {
                const result = await this.txtExtractor.extract(file.buffer);
                return [result];
            }

            case 'application/pdf': {
                const result = this.pdfExtractor.extract(file.buffer);
                return (await result).map(page => page.text);
            }

            case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
                const result = await this.docxExtractor.extract(file.buffer);
                return result.split(/\s*—\s*Page\s*\d+\s*—\s*/);
            }

            default:
                throw new UnsupportedFileFormatException(file.mimetype);
        }
    }
}
