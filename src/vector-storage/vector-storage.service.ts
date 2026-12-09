import { Injectable } from '@nestjs/common';
import { QdrantVectorStore } from '@langchain/qdrant';
import { Document } from 'langchain';

@Injectable()
export class VectorStorageService {
    constructor(private readonly vectorStore: QdrantVectorStore) {}

    async saveDocument(text: string) {
        const document = new Document({
            pageContent: text,
        });

        await this.vectorStore.addDocuments([document]);
    }

    async saveChunks(chunks: string[], metadata: Record<string, any> = {}) {
        const documents = chunks.map(chunk => new Document(
            {
                pageContent: chunk,
                metadata: {
                    ...metadata
                }
             }
        ));
        await this.vectorStore.addDocuments(documents);
    }
}
