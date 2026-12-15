import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigurationException } from '../exceptions/types/configuration.exception';

@Injectable()
export class ChunkingService {
    private readonly chunkSize: number;
    private readonly chunkOverlap: number;
    constructor(private readonly configService: ConfigService) {
        this.chunkSize = Number(this.configService.get('CHUNK_SIZE'));
        this.chunkOverlap = Number(this.configService.get('CHUNK_OVERLAP'));

        if (
            this.chunkOverlap < 1 ||
            this.chunkOverlap >= this.chunkSize
        ) {
            throw new ConfigurationException('CHUNK_OVERLAP must be more that zero andsmaller than CHUNK_SIZE');
        }
    }

    chunkBySizeWithOverlap(text: string): string[] {
        const chunks: string[] = [];
        let words = text.split(/\s+/);
        let start = 0;

        while (start < words.length) {
            const end = start + this.chunkSize;
            chunks.push(words.slice(start, end).join(' '));
            start += this.chunkSize - this.chunkOverlap;
        }
        return chunks;
    }
}