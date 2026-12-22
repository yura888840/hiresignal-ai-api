import { Injectable } from '@nestjs/common';

@Injectable()
export class TxtExtractor {
    async extract(content: Buffer): Promise<string> {
        return content.toString();
    }
}
