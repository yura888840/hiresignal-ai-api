// import { Injectable } from '@nestjs/common';

// @Injectable()
// export class TxtExtractor {
//     async extract(content: Buffer): Promise<string> {
//         return Promise.resolve(content.toString('utf-8'));
//     }
// }

import { Injectable } from '@nestjs/common';

@Injectable()
export class TxtExtractor {
    async extract(content: Buffer): Promise<string> {
        return content.toString();
    }
}
