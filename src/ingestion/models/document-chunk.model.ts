import { SourceMetadata } from './source-metadata.model';

export class DocumentChunk {
    constructor(content: string, source: SourceMetadata) {
        this.content = content;
        this.source = source;
    }

    content: string;
    source: SourceMetadata;
}
