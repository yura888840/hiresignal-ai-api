import { ConfigService } from '@nestjs/config';
import { Document } from 'langchain';
import { ConfigurationException } from '../exceptions/types/configuration.exception';
import { ChunkingService } from './chunking.service';

describe('ChunkingService', () => {
    const createService = (
        chunkSize: number,
        overlap: number,
    ): ChunkingService =>
        new ChunkingService({
            get: (key: string) =>
                key === 'CHUNK_SIZE_IN_WORDS'
                    ? String(chunkSize)
                    : String(overlap),
        } as ConfigService);

    it('attributes chunks to their source filename and page', () => {
        const service = createService(10, 2);

        const chunks = service.chunkBySizeWithOverlap(
            ['first page text', 'second page text'],
            'resume.pdf',
        );

        expect(chunks).toHaveLength(2);
        expect(
            chunks.map(({ pageContent, metadata }) => ({
                pageContent,
                metadata,
            })),
        ).toEqual([
            {
                pageContent: 'first page text',
                metadata: { docTitle: 'resume.pdf', page: 1 },
            },
            {
                pageContent: 'second page text',
                metadata: { docTitle: 'resume.pdf', page: 2 },
            },
        ]);
        expect(chunks.every((chunk) => chunk instanceof Document)).toBe(true);
    });

    it('preserves original page indexes when blank pages are skipped', () => {
        const service = createService(10, 2);

        const chunks = service.chunkBySizeWithOverlap(
            ['first page', '   ', '', 'fourth page'],
            'resume.pdf',
        );

        expect(chunks.map((chunk) => chunk.metadata['page'])).toEqual([1, 4]);
    });

    it('overlaps adjacent chunks by the configured word count', () => {
        const service = createService(4, 2);

        expect(
            service
                .chunkBySizeWithOverlap(
                    ['one two three four five six seven'],
                    'resume.txt',
                )
                .map((chunk) => chunk.pageContent),
        ).toEqual([
            'one two three four',
            'three four five six',
            'five six seven',
            'seven',
        ]);
    });

    it('rejects invalid overlap configuration', () => {
        expect(() => createService(4, 0)).toThrow(ConfigurationException);
        expect(() => createService(4, 4)).toThrow(ConfigurationException);
    });
});
