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

    it('routes plain text files to TxtExtractor', async () => {
        const buffer = Buffer.from('plain text');
        txtExtract.mockResolvedValue('plain text');

        await expect(
            extractor.extract({
                mimetype: 'text/plain',
                buffer,
            } as Express.Multer.File),
        ).resolves.toBe('plain text');
        expect(txtExtract).toHaveBeenCalledWith(buffer);
    });

    it('routes PDF files to PdfExtractor', async () => {
        const buffer = Buffer.from('pdf content');
        pdfExtract.mockResolvedValue('pdf text');

        await expect(
            extractor.extract({
                mimetype: 'application/pdf',
                buffer,
            } as Express.Multer.File),
        ).resolves.toBe('pdf text');
        expect(pdfExtract).toHaveBeenCalledWith(buffer);
    });

    it('routes DOCX files to DocxExtractor', async () => {
        const buffer = Buffer.from('docx content');
        const mimetype =
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        docxExtract.mockResolvedValue('docx text');

        await expect(
            extractor.extract({
                mimetype,
                buffer,
            } as Express.Multer.File),
        ).resolves.toBe('docx text');
        expect(docxExtract).toHaveBeenCalledWith(buffer);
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
