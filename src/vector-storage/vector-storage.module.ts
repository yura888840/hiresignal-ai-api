import { Module } from '@nestjs/common';
import { VectorStorageService } from './vector-storage.service';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { QdrantClient } from '@qdrant/js-client-rest';
import { QdrantVectorStore } from '@langchain/qdrant';
import { QdrantClient as ScoredQdrantClient } from './clients/qdrant.client';

@Module({
    providers: [
        VectorStorageService,
        ScoredQdrantClient,
        {
            provide: GoogleGenerativeAIEmbeddings,
            useFactory: (configService: ConfigService) => {
                return new GoogleGenerativeAIEmbeddings({
                    apiKey: configService.getOrThrow('GEMINI_API_KEY'),
                    model: configService.getOrThrow('GEMINI_EMBEDDING_MODEL'),
                });
            },
            inject: [ConfigService],
        },
        {
            provide: QdrantClient,
            useFactory: (configService: ConfigService): QdrantClient => {
                return new QdrantClient({
                    url: configService.getOrThrow('QDRANT_URL'),
                });
            },
            inject: [ConfigService],
        },
        {
            provide: QdrantVectorStore,
            useFactory: (
                client: QdrantClient,
                embeddings: GoogleGenerativeAIEmbeddings,
                config: ConfigService,
            ) => {
                return new QdrantVectorStore(embeddings, {
                    client,
                    collectionName: config.getOrThrow(
                        'KNOWLEDGE_DB_COLLECTION_NAME',
                    ),
                });
            },

            inject: [QdrantClient, GoogleGenerativeAIEmbeddings, ConfigService],
        },
        VectorStorageService,
    ],
    exports: [VectorStorageService, ScoredQdrantClient],
})
export class VectorStorageModule {}
