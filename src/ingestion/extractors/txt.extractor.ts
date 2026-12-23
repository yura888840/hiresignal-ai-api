import { Injectable } from '@nestjs/common';
import { DocumentPart } from '../models/document-part.model';
import { SourceMetadata } from '../models/source-metadata.model';

@Injectable()
export class TxtExtractor {
    async extract(content: Buffer, fileName: string): Promise<DocumentPart[]> {
        return [
            new DocumentPart(content.toString(), new SourceMetadata(fileName)),
        ];
    }
}
