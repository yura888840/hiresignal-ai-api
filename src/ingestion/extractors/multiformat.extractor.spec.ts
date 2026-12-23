import { DocxExtractor } from './docx.extractor';
import { MultiformatExtractor } from './multiformat.extractor';
import { PdfExtractor } from './pdf.extractor';
import { TxtExtractor } from './txt.extractor';
import { UnsupportedFileFormatException } from '../../exceptions/types/unsupported-file-format.exception';
import { DocumentPart } from '../models/document-part.model';
import { SourceMetadata } from '../models/source-metadata.model';

describe('MultiformatExtractor', () => {
    const txtExtract = jest.fn();
    const pdfExtract = jest.fn();
    const docxExtract = jest.fn();
    const extractor = new MultiformatExtractor(
        { extract: txtExtract } as TxtExtractor,
        { extract: pdfExtract } as PdfExtractor,
        { extract: docxExtract } as DocxExtractor,
    );

    beforeEach(() => jest.resetAllMocks());

    it.each([
        ['text/plain', txtExtract],
        ['application/pdf', pdfExtract],
        [
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            docxExtract,
        ],
    ])(
        'forwards the filename and returns the source parts for %s',
        async (mimetype, extract) => {
            const buffer = Buffer.from('content');
            const parts = [
                new DocumentPart('text', new SourceMetadata('file', 7)),
            ];
            extract.mockResolvedValue(parts);
            await expect(
                extractor.extract({
                    mimetype,
                    buffer,
                    originalname: 'file',
                } as Express.Multer.File),
            ).resolves.toBe(parts);
            expect(extract).toHaveBeenCalledWith(buffer, 'file');
        },
    );

    it('propagates extraction failures', async () => {
        const error = new Error('PDF extraction failed');
        pdfExtract.mockRejectedValue(error);
        await expect(
            extractor.extract({
                mimetype: 'application/pdf',
                buffer: Buffer.from('invalid'),
            } as Express.Multer.File),
        ).rejects.toBe(error);
    });

    it('rejects unsupported file formats', async () => {
        await expect(
            extractor.extract({
                mimetype: 'application/unsupported',
            } as Express.Multer.File),
        ).rejects.toBeInstanceOf(UnsupportedFileFormatException);
    });
});
