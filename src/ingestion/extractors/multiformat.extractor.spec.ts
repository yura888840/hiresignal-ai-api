import { DocxExtractor } from './docx.extractor';
import { MultiformatExtractor } from './multiformat.extractor';
import { PdfExtractor } from './pdf.extractor';
import { TxtExtractor } from './txt.extractor';
import { UnsupportedFileFormatException } from '../../exceptions/types/unsupported-file-format.exception';

describe('MultiformatExtractor', () => {
    let extractor: MultiformatExtractor;
    let txtExtractor: jest.Mocked<TxtExtractor>;
    let pdfExtractor: jest.Mocked<PdfExtractor>;
    let docxExtractor: jest.Mocked<DocxExtractor>;
    let txtExtract: jest.MockedFunction<TxtExtractor['extract']>;
    let pdfExtract: jest.MockedFunction<PdfExtractor['extract']>;
    let docxExtract: jest.MockedFunction<DocxExtractor['extract']>;

    beforeEach(() => {
        txtExtract = jest.fn();
        pdfExtract = jest.fn();
        docxExtract = jest.fn();
        txtExtractor = { extract: txtExtract };
        pdfExtractor = { extract: pdfExtract };
        docxExtractor = { extract: docxExtract };
        extractor = new MultiformatExtractor(
            txtExtractor,
            pdfExtractor,
            docxExtractor,
        );
    });

    it('returns a plain text file as one extracted page', async () => {
        const buffer = Buffer.from('plain text');
        txtExtract.mockResolvedValue('plain text');

        await expect(
            extractor.extract({
                mimetype: 'text/plain',
                buffer,
            } as Express.Multer.File),
        ).resolves.toEqual(['plain text']);
        expect(txtExtract).toHaveBeenCalledWith(buffer);
    });

    it('returns PDF page text separately and in document order', async () => {
        const buffer = Buffer.from('pdf content');
        pdfExtract.mockResolvedValue([
            { text: 'first page' },
            { text: 'second page' },
        ] as Awaited<ReturnType<PdfExtractor['extract']>>);

        await expect(
            extractor.extract({
                mimetype: 'application/pdf',
                buffer,
            } as Express.Multer.File),
        ).resolves.toEqual(['first page', 'second page']);
        expect(pdfExtract).toHaveBeenCalledWith(buffer);
    });

    it('splits DOCX text at page delimiters', async () => {
        const buffer = Buffer.from('docx content');
        const mimetype =
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        docxExtract.mockResolvedValue(
            'first page text — Page 1 — second page text — Page 2 — third page text',
        );

        await expect(
            extractor.extract({
                mimetype,
                buffer,
            } as Express.Multer.File),
        ).resolves.toEqual([
            'first page text',
            'second page text',
            'third page text',
        ]);
        expect(docxExtract).toHaveBeenCalledWith(buffer);
    });

    it('propagates extraction failures', async () => {
        const error = new Error('PDF extraction failed');
        pdfExtract.mockRejectedValue(error);

        await expect(
            extractor.extract({
                mimetype: 'application/pdf',
                buffer: Buffer.from('invalid PDF'),
            } as Express.Multer.File),
        ).rejects.toBe(error);
    });

    it('rejects unsupported file formats', async () => {
        const mimetype = 'application/unsupported';

        await expect(
            extractor.extract({
                mimetype,
                buffer: Buffer.from('unsupported content'),
            } as Express.Multer.File),
        ).rejects.toBeInstanceOf(UnsupportedFileFormatException);
    });
});
