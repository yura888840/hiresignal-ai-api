import { Injectable } from '@nestjs/common';
import mammouth from 'mammoth';
import { DocumentPart } from '../models/document-part.model';
import { SourceMetadata } from '../models/source-metadata.model';

@Injectable()
export class DocxExtractor {
    async extract(content: Buffer, fileName: string): Promise<DocumentPart[]> {
        const result = await mammouth.extractRawText({ buffer: content });
        const pages = result.value.split(/\s*—\s*Page\s*\d+\s*—\s*/);

        return pages.map(
            (content: string, index: number) =>
                new DocumentPart(content, new SourceMetadata(fileName, index + 1)),
        );
    }
}
