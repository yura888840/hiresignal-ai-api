import { Injectable } from '@nestjs/common';

@Injectable()
export class CleanService {
    clean(text: string): string {
        return text.replace(/\s+/g, ' ').trim();
    }
}
