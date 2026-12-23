import { Injectable } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';
import { DocumentPart } from '../models/document-part.model';
import { SourceMetadata } from '../models/source-metadata.model';

@Injectable()
export class PdfExtractor {
    async extract(content: Buffer, fileName: string): Promise<DocumentPart[]> {
        const parser = new PDFParse({ data: content });
        try {
            const result = await parser.getText();
            
            return result.pages.map(
                (page) =>
                    new DocumentPart(
                        page.text,
                        new SourceMetadata(fileName, page.num),
                    ),
            );
        } finally {
            await parser.destroy();
        }
    }
}
