import { ConfigService } from '@nestjs/config';
import { ConfigurationException } from '../exceptions/types/configuration.exception';
import { ChunkingService } from './chunking.service';
import { DocumentPart } from './models/document-part.model';
import { SourceMetadata } from './models/source-metadata.model';

describe('ChunkingService', () => {
    const createService = (chunkSize: number, overlap: number) =>
        new ChunkingService({
            get: (key: string) =>
                key === 'CHUNK_SIZE_IN_WORDS'
                    ? String(chunkSize)
                    : String(overlap),
        } as ConfigService);
    const part = (content: string, name: string, page?: number) =>
        new DocumentPart(content, new SourceMetadata(name, page));

    it('retains actual sources through skipped pages and multiple chunks', () => {
        const chunks = createService(4, 2).chunkBySizeWithOverlap([
            part('   ', 'resume.pdf', 2),
            part('one two three four five', 'resume.pdf', 8),
            part('other text', 'notes.txt'),
        ]);

        expect(chunks).toEqual([
            {
                content: 'one two three four',
                source: { documentName: 'resume.pdf', pageNumber: 8 },
            },
            {
                content: 'three four five',
                source: { documentName: 'resume.pdf', pageNumber: 8 },
            },
            {
                content: 'five',
                source: { documentName: 'resume.pdf', pageNumber: 8 },
            },
            { content: 'other text', source: { documentName: 'notes.txt' } },
        ]);
    });

    it('overlaps adjacent chunks by the configured word count', () => {
        expect(
            createService(4, 2)
                .chunkBySizeWithOverlap([
                    part('one two three four five six seven', 'resume.txt'),
                ])
                .map((chunk) => chunk.content),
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
