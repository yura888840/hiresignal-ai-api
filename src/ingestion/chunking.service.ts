import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigurationException } from '../exceptions/types/configuration.exception';
import { DocumentChunk } from './models/document-chunk.model';
import { DocumentPart } from './models/document-part.model';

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

    chunkBySizeWithOverlap(texts: DocumentPart[]): DocumentChunk[] {
        const chunks: DocumentChunk[] = [];

        for (const documentPart of texts) {
            const text = documentPart.content;

            if (!text || text.trim() === '') {
                continue;
            }

            const textParts = this.chunkOneTextBySizeWithOverlap(text);

            for (const part of textParts) {
                const chunkWithSourceAttribution = new DocumentChunk(
                    part,
                    documentPart.sourceMetadata,
                );

                chunks.push(chunkWithSourceAttribution);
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
