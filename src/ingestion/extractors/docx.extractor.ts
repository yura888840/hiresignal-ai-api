import { Injectable } from '@nestjs/common';
import mammouth from 'mammoth';

@Injectable()
export class DocxExtractor {
    async extract(content: Buffer): Promise<string> {
        const result = await mammouth.extractRawText({ buffer: content });
        return result.value;
    }
}
