import { CleanService } from './clean.service';

describe('CleanService', () => {
    let service: CleanService;

    beforeEach(() => {
        service = new CleanService();
    });

    it('removes a Ukrainian PDF page header', async () => {
        await expect(
            service.clean('ПРАЦЯ / БАЗА ЗНАНЬ • 15.12.2026 Я'),
        ).resolves.toBe('');
    });

    it('removes a trailing PDF page marker while retaining the text', async () => {
        await expect(
            service.clean(
                'контакти. Збережіть власну копію резюме окремо, оскільки сторінка пошуку попереджає про локальне зберігання даних у демоверсії. -- 1 of 1 --',
            ),
        ).resolves.toBe(
            'контакти. Збережіть власну копію резюме окремо, оскільки сторінка пошуку попереджає про локальне зберігання даних у демоверсії.',
        );
    });
});
