import { Injectable } from '@nestjs/common';

@Injectable()
export class CleanService {

    cleanTexts(texts: string[]): string[] {
        return texts.map((text) => this.clean(text));
    }

    private clean(text: string): string {

        text = this.normalizeLineEndings(text);
        text = this.collapseSpaces(text);
        text = this.removePdfPageHeader(text);
        text = this.removePdfPageMarker(text);
        text = this.removePdfPageMarkerAtTheEndOfText(text);

        return text;
    }

    private normalizeLineEndings(text: string): string {
        return text.replace(/\r\n?/g, '\n');
    }

    private collapseSpaces(text: string): string {
        return text.replace(/ +/g, ' ').trim();
    }

    private removePdfPageHeader(text: string): string {
        // сyrilic letters
        return text.replace(
            /^\s*ПРАЦЯ\s*\/\s*[\p{L}\s]+\s*•\s*\d{2}\.\d{2}\.\d{4}.*$/gimu,
            '',
        );
    }

    private removePdfPageMarker(text: string): string {
        // разрыв страницы в pdf
        //  -- 2 of 4 --
        return text.replace(/^\s*--\s*\d+\s*of\s*\d+\s*--\s*$/gim, '');
    }

    private removePdfPageMarkerAtTheEndOfText(text: string): string {
        return text.replace(/\s*--\s*\d+\s*of\s*\d+\s*--\s*$/i, '');
    }
}
