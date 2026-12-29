import { DatabaseTestContext } from './database';

describe('DatabaseTestContext (IT)', () => {
    let owner: DatabaseTestContext;

    beforeEach(async () => {
        owner = new DatabaseTestContext();
        await owner.start();
    }, 30_000);

    afterEach(async () => owner.close(), 30_000);

    it('preserves an existing schema and reports setup and cleanup failures', async () => {
        const collision = new DatabaseTestContext();
        Object.defineProperty(collision, 'schema', {
            value: owner['schema'],
        });
        const cleanupError = new Error('injected cleanup failure');
        const close = collision.close.bind(collision);
        const closeSpy = jest
            .spyOn(collision, 'close')
            .mockImplementation(async () => {
                await close();
                throw cleanupError;
            });

        try {
            let failure: unknown;
            try {
                await collision.start();
            } catch (error) {
                failure = error;
            }
            expect(failure).toBeInstanceOf(AggregateError);
            expect((failure as AggregateError).errors).toEqual([
                expect.objectContaining({ code: '42P06' }),
                cleanupError,
            ]);
            expect(await owner.user()).toMatchObject({ name: 'Test User' });
        } finally {
            closeSpy.mockRestore();
            await collision.close();
        }
    });

    it('reports all teardown failures and leaves other contexts usable', async () => {
        const context = new DatabaseTestContext();
        await context.start();
        const appClose = context.app.close.bind(context.app);
        const query = context.ds.query.bind(context.ds);
        const appError = new Error('injected app close failure');
        const dropError = new Error('injected schema drop failure');
        const appSpy = jest
            .spyOn(context.app, 'close')
            .mockImplementation(async () => {
                await appClose();
                throw appError;
            });
        const querySpy = jest
            .spyOn(context.ds, 'query')
            .mockImplementation(async (...args) => {
                const result = await query(...args);
                if (args[0].startsWith('DROP SCHEMA')) throw dropError;
                return result;
            });

        try {
            await expect(context.close()).rejects.toMatchObject({
                errors: [appError, dropError],
            });
            expect(context.ds.isInitialized).toBe(false);
            expect(await owner.user()).toMatchObject({ name: 'Test User' });
        } finally {
            appSpy.mockRestore();
            querySpy.mockRestore();
            await context.close();
        }
    });
});
