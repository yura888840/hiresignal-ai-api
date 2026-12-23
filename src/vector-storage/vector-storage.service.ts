import { Injectable } from '@nestjs/common';
import { QdrantVectorStore } from '@langchain/qdrant';
import { Document } from 'langchain';
import { DocumentChunk } from '../ingestion/models/document-chunk.model';
import { ConfigService } from '@nestjs/config';
import { DocumentInterface } from '@langchain/core/documents';
import { QdrantClient as ScoredQdrantClient } from './clients/qdrant.client';
import { SearchResponseDto, SearchResultDto } from './dto/search-response.dto';

@Injectable()
export class VectorStorageService {
    private readonly topKValue: number;
    constructor(
        private readonly vectorStore: QdrantVectorStore,
        private readonly configService: ConfigService,
        private readonly scoredQdrantClient: ScoredQdrantClient,
    ) {
        this.topKValue = Number(this.configService.getOrThrow('TOP_K_VALUE'));
    }

    async saveDocument(text: string) {
        const document = new Document({
            pageContent: text,
        });

        await this.vectorStore.addDocuments([document]);
    }

    async saveChunks(
        chunks: DocumentChunk[],
        metadata: Record<string, any> = {},
    ) {
        const documents = chunks.map((chunk) => {
            return new Document({
                pageContent: chunk.content,
                metadata: {
                    docTitle: chunk.source.documentName,
                    ...(chunk.source.pageNumber !== undefined && {
                        pageNumber: chunk.source.pageNumber,
                    }),
                    ...metadata,
                },
            });
        });
        await this.vectorStore.addDocuments(documents);
    }

    async getRelevantChunks(request: string): Promise<string[]> {
        const results: DocumentInterface[] =
            await this.vectorStore.similaritySearch(request, this.topKValue);

        return this.mapDocumentsToTexts(results);
    }

    async searchSimilar(embedding: number[]): Promise<string[]> {
        const chunks: SearchResponseDto =
            await this.scoredQdrantClient.searchSimilar(embedding);

        return chunks.chunks.map((c) => c.chunk);
    }

    private mapDocumentsToTexts(documents: DocumentInterface[]): string[] {
        return documents.map((d: DocumentInterface) => d.pageContent);
    }
}
