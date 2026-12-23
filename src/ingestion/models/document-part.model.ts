import { SourceMetadata } from './source-metadata.model';

export class DocumentPart {
    constructor(content: string, sourceMetadata: SourceMetadata) {
        this.content = content;
        this.sourceMetadata = sourceMetadata;
    }

    content: string;
    sourceMetadata: SourceMetadata;
}