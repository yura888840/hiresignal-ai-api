import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { SearchResponseDto, SearchResultDto } from '../dto/search-response.dto';
import { ConfigurationException } from '../../exceptions/types/configuration.exception';
import { MalformedHttpClientResponseException } from '../../exceptions/types/malformed-http-client-response.exception';

@Injectable()
export class QdrantClient {
    private readonly httpClient: axios.AxiosInstance;
    private readonly collectionName: string;
    private readonly topKValue: number;

    constructor(configService: ConfigService) {
        this.httpClient = axios.create({
            baseURL: String(configService.getOrThrow('QDRANT_URL')),
            timeout: 10000,
        });
        this.collectionName = configService.getOrThrow(
            'KNOWLEDGE_DB_COLLECTION_NAME',
        );
        this.topKValue = Number(configService.getOrThrow('TOP_K_VALUE'));

        if (this.topKValue < 1) {
            throw new ConfigurationException(
                'TOP_K_VALUE must be a positive integer',
            );
        }
    }

    async searchSimilar(
        embedding: number[],
    ): Promise<SearchResponseDto> {
        const response = await this.httpClient.post(
            `/collections/${encodeURIComponent(this.collectionName)}/points/query`,
            {
                query: embedding,
                limit: this.topKValue,
                with_payload: ['content'],
                with_vector: false,
            },
        );
        const data = response.data;
        if (
            !this.isRecord(data) ||
            !this.isRecord(data.result) ||
            !Array.isArray(data.result.points)
        ) {
            throw new MalformedHttpClientResponseException(
                'Malformed Qdrant response: expected result.points',
            );
        }
        const searchResult = new SearchResponseDto();
        const chunks = data.result.points.map(
            (point: { payload: { content: string }; score: number }) => {
                return {
                    chunk: point.payload.content,
                    score: point.score,
                } as SearchResultDto;
            },
        );
        searchResult.chunks = chunks;
        return searchResult;
    }

    private isRecord(value: unknown): value is Record<string, unknown> {
        return (
            typeof value === 'object' && value !== null && !Array.isArray(value)
        );
    }
}
