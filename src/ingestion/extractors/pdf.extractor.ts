import { Injectable } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';

@Injectable()
export class PdfExtractor {
    async extract(content: Buffer): Promise<string> {
        const parser = new PDFParse({ data: content });
        const result = await parser.getText();
        // LoadParameters - позволяет задать параметры загрузки PDF
        //.  может быть использовано для - задания параметров (schema для pdf )

        // выгружаем объект из памяти ОС
        await parser.destroy();

        return result.text;
    }
}
