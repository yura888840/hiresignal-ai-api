import { CleanService } from './clean.service';

describe('CleanService', () => {
    let service: CleanService;

    beforeEach(() => {
        service = new CleanService();
    });

    it('cleans each extracted page while retaining the page array', () => {
        expect(
            service.cleanTexts([
                'ПРАЦЯ / БАЗА ЗНАНЬ • 15.12.2026 Я',
                '  page two  ',
            ]),
        ).toEqual(['', 'page two']);
    });

    it('removes a trailing PDF page marker while retaining page text', () => {
        expect(
            service.cleanTexts([
                'контакти. Збережіть власну копію резюме окремо, оскільки сторінка пошуку попереджає про локальне зберігання даних у демоверсії. -- 1 of 1 --',
            ]),
        ).toEqual([
            'контакти. Збережіть власну копію резюме окремо, оскільки сторінка пошуку попереджає про локальне зберігання даних у демоверсії.',
        ]);
    });

    it('cleans page markers without merging neighboring pages', () => {
        expect(
            service.cleanTexts(['first page -- 1 of 2 --', '-- 2 of 2 --']),
        ).toEqual(['first page', '']);
    });
});
