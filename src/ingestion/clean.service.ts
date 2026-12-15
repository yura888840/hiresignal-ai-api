import { Injectable } from '@nestjs/common';

@Injectable()
export class CleanService {
    // clean(text: string): string {
    //     return text.replace(/\s+/g, ' ').trim();
    // }

    async clean(text: string): Promise<string> {
        // оркестратор

        text = this.normalizeLineEndings(text);
        text = this.collapseSpaces(text);
        text = this.removeCompanyName(text);
        text = this.removeCopyright(text);

        return text;
    }

    // нормализация окончания строк

    private normalizeLineEndings(text: string): string {
        return text.replace(/\r\n?/g, '\n');
    }

    private collapseSpaces(text: string): string {
        return text.replace(/ +/g, ' ').trim();
    }

    // якоря - начала строки ^ (документа), конца строки $ (документа)

    private removeCompanyName(text: string): string {
        return text.replace(/^\s*europrotect insurance\s*$/gim, '');
        // i - регистронезависимый поиск
        // m - многострочный режим, ^ и $ работают на каждой строке
        //      по сути, режим работы якорей
    }

    private removeCopyright(text: string): string {
        return text.replace(/^\s*©europrotect insurance\s*$/gim, '');
    }

    // можем вынести в переменную (может быть, regexp для компании и копирайта)

    private removePdfPageMarker(text: string): string {
        // разрыв страницы в pdf
        //  -- 2 of 4 --
        return text.replace(/^\s*--\s*\d+\s*of\s*\d+\s*--\s*$/gim, '');
    }
}
