import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { DocxExtractor } from './docx.extractor';
import { PdfExtractor } from './pdf.extractor';
import { TxtExtractor } from './txt.extractor';

jest.mock('mammoth', () => ({
    __esModule: true,
    default: { extractRawText: jest.fn() },
}));
jest.mock('pdf-parse', () => ({ PDFParse: jest.fn() }));

describe('source extractors', () => {
    beforeEach(() => jest.resetAllMocks());

    it('uses the PDF parser page numbers rather than array indexes', async () => {
        const getText = jest.fn().mockResolvedValue({
            pages: [
                { num: 2, text: '' },
                { num: 7, text: 'page seven' },
            ],
        });
        const destroy = jest.fn().mockResolvedValue(undefined);
        jest.mocked(PDFParse).mockImplementation(
            () => ({ getText, destroy }) as unknown as PDFParse,
        );
        const content = Buffer.from('pdf');
        await expect(
            new PdfExtractor().extract(content, 'resume.pdf'),
        ).resolves.toEqual([
            {
                content: '',
                sourceMetadata: { documentName: 'resume.pdf', pageNumber: 2 },
            },
            {
                content: 'page seven',
                sourceMetadata: { documentName: 'resume.pdf', pageNumber: 7 },
            },
        ]);
        expect(PDFParse).toHaveBeenCalledWith({ data: content });
        expect(destroy).toHaveBeenCalledTimes(1);
    });

    it('destroys the PDF parser when extraction fails', async () => {
        const error = new Error('invalid PDF');
        const destroy = jest.fn().mockResolvedValue(undefined);
        jest.mocked(PDFParse).mockImplementation(
            () =>
                ({
                    getText: jest.fn().mockRejectedValue(error),
                    destroy,
                }) as unknown as PDFParse,
        );
        await expect(
            new PdfExtractor().extract(Buffer.from('invalid'), 'resume.pdf'),
        ).rejects.toBe(error);
        expect(destroy).toHaveBeenCalledTimes(1);
    });

    it('uses sequential page numbers for DOCX delimiter splitting', async () => {
        jest.mocked(mammoth.extractRawText).mockResolvedValue({
            value: 'first — Page 7 — second',
            messages: [],
        });
        await expect(
            new DocxExtractor().extract(Buffer.from('docx'), 'resume.docx'),
        ).resolves.toEqual([
            {
                content: 'first',
                sourceMetadata: { documentName: 'resume.docx', pageNumber: 1 },
            },
            {
                content: 'second',
                sourceMetadata: { documentName: 'resume.docx', pageNumber: 2 },
            },
        ]);
    });

    it('attributes text without inventing a page number', async () => {
        await expect(
            new TxtExtractor().extract(Buffer.from('hello'), 'notes.txt'),
        ).resolves.toEqual([
            { content: 'hello', sourceMetadata: { documentName: 'notes.txt' } },
        ]);
    });
});
