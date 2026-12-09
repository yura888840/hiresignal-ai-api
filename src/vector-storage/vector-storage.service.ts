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
}
