import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigurationException } from '../exceptions/types/configuration.exception';
import { Document } from 'langchain';

@Injectable()
export class ChunkingService {
    private readonly chunkSize: number;
    private readonly overlap: number;
    constructor(private readonly configService: ConfigService) {
        this.chunkSize = Number(this.configService.get('CHUNK_SIZE_IN_WORDS'));
        this.overlap = Number(this.configService.get('CHUNK_OVERLAP_IN_WORDS'));

        if (this.overlap < 1 || this.overlap >= this.chunkSize) {
            throw new ConfigurationException(
                'CHUNK_OVERLAP_IN_WORDS must be more that zero and smaller than CHUNK_SIZE_IN_WORDS',
            );
        }
    }

    chunkBySizeWithOverlap(texts: string[], fileName: string): Document[] {
        const chunks: Document[] = [];

        for (let i = 0; i < texts.length; i++) {
            const text = texts[i];

            if (!text || text.trim() === '') {
                continue;
            }

            const textParts = this.chunkOneTextBySizeWithOverlap(text);
            for (const part of textParts) {
                const chunk = new Document({
                    pageContent: part,
                    metadata: {
                        docTitle: fileName,
                        page: i + 1,
                    },
                });
                chunks.push(chunk);
            }
        }
        return chunks;
    }

    chunkOneTextBySizeWithOverlap(text: string): string[] {
        const result: string[] = [];
        const allWords = text.split(/\s+/);
        let start = 0;

        while (start < allWords.length) {
            const end = start + this.chunkSize;

            const chunk = allWords.slice(start, end).join(' ').trim();
            result.push(chunk);
            start = end - this.overlap;
        }
        return result;
    }
}
