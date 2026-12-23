import { CleanService } from './clean.service';
import { DocumentPart } from './models/document-part.model';
import { SourceMetadata } from './models/source-metadata.model';

describe('CleanService', () => {
    const service = new CleanService();

    it('cleans each part in place without changing its source or merging pages', () => {
        const source = new SourceMetadata('resume.pdf', 7);
        const parts = [
            new DocumentPart(
                'ПРАЦЯ / БАЗА ЗНАНЬ • 15.12.2026 Я',
                new SourceMetadata('resume.pdf', 1),
            ),
            new DocumentPart('  first page -- 7 of 8 --', source),
            new DocumentPart(
                '-- 8 of 8 --',
                new SourceMetadata('resume.pdf', 8),
            ),
        ];
        service.cleanTexts(parts);
        expect(parts.map((part) => part.content)).toEqual([
            '',
            'first page',
            '',
        ]);
        expect(parts[1].sourceMetadata).toBe(source);
    });

    it('removes a trailing PDF page marker while retaining page text', () => {
        const parts = [
            new DocumentPart(
                'контакти. -- 1 of 1 --',
                new SourceMetadata('resume.pdf', 1),
            ),
        ];
        service.cleanTexts(parts);
        expect(parts[0].content).toBe('контакти.');
    });
});
