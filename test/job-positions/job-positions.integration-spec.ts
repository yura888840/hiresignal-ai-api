import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { itEnforcesRoles } from '../helpers/authorization';
import { Employer } from '../../src/employers/employer.entity';
import { EmploerVerificiationStatus } from '../../src/employers/enums/emploer-verification-status.enum';
import { JobPosition } from '../../src/job-positions/job-position.entity';
import {
    AuthenticatedRequest,
    DatabaseTestContext,
} from '../helpers/database';

describe('JobPositionsController (IT)', () => {
    const path = '/job-positions';
    const missingId = 2147483647;
    let ctx: DatabaseTestContext;
    let request: AuthenticatedRequest;

    beforeEach(async () => {
        ctx = new DatabaseTestContext();
        await ctx.start();
        request = await ctx.requestAs(UserRole.ADMIN);
    }, 30_000);
    afterEach(async () => ctx.close(), 30_000);

    async function employer() {
        return ctx.db.getRepository(Employer).save({
            user: await ctx.user(),
            verificationStatus: EmploerVerificiationStatus.PENDING_VERIFICATION,
        });
    }

    function input(employerId: number) {
        return {
            employer_id: employerId,
            title: 'Engineer',
            desc: 'A'.repeat(100),
            location: 'Remote',
            salary: '100',
            requirements: 'TypeScript',
        };
    }

    async function position(approved = false) {
        const owner = await employer();
        return ctx.db.getRepository(JobPosition).save({
            ...input(owner.id),
            approved,
        });
    }

    describe('authorization', () => {
        const writers = [UserRole.ADMIN, UserRole.EMPLOYER];
        const readers = Object.values(UserRole);

        itEnforcesRoles(
            () => ctx,
            [
                ['post', path, writers],
                ['get', path, readers],
                ['get', `${path}/${missingId}`, readers],
                ['patch', `${path}/${missingId}`, writers],
                ['patch', `${path}/${missingId}/approve`, writers],
                ['delete', `${path}/${missingId}`, writers],
            ],
        );

        it('should let a candidate read a position', async () => {
            const saved = await position();
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            const response = await asCandidate(ctx.server)
                .get(`${path}/${saved.id}`)
                .expect(HttpStatus.OK);

            expect(response.body).toMatchObject({
                id: saved.id,
                employer_id: saved.employer_id,
                title: saved.title,
            });
        });

        it('should keep the position when a candidate tries to delete it', async () => {
            const saved = await position();
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            await asCandidate(ctx.server)
                .delete(`${path}/${saved.id}`)
                .expect(HttpStatus.FORBIDDEN);

            expect(
                await ctx.db
                    .getRepository(JobPosition)
                    .existsBy({ id: saved.id }),
            ).toBe(true);
        });
    });

    describe('create', () => {
        it('creates an unapproved position with its employer', async () => {
            const owner = await employer();
            const fields = input(owner.id);
            const response = await request(ctx.server)
                .post(path)
                .send(fields)
                .expect(HttpStatus.CREATED);
            expect(response.body).toEqual({
                id: expect.any(Number),
                ...fields,
                approved: false,
            });
            const saved = await ctx.db
                .getRepository(JobPosition)
                .findOneOrFail({
                    where: { id: response.body.id },
                    relations: { employer: true },
                });
            expect(saved).toMatchObject({
                ...fields,
                approved: false,
                employer: { id: owner.id },
            });
        });

        it('rejects invalid fields', async () => {
            const owner = await employer();
            for (const [fields, message] of [
                [
                    { ...input(owner.id), title: 'x' },
                    'title must be longer than or equal to 2 characters',
                ],
                [
                    { ...input(owner.id), desc: 'short' },
                    'desc must be longer than or equal to 100 characters',
                ],
                [
                    { ...input(owner.id), salary: '0' },
                    'Salary must be greater than zero',
                ],
            ]) {
                await request(ctx.server)
                    .post(path)
                    .send(fields)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toContain(message),
                    );
            }
            expect(await ctx.db.getRepository(JobPosition).count()).toBe(0);
        });

        it('rejects a missing employer ID', async () => {
            const fields = input(1);
            const { employer_id: _employerId, ...withoutEmployer } = fields;
            await request(ctx.server)
                .post(path)
                .send(withoutEmployer)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toContain(
                        'employer_id must be an integer number',
                    ),
                );
            expect(await ctx.db.getRepository(JobPosition).count()).toBe(0);
        });

        it('rejects non-integer and non-positive employer IDs', async () => {
            for (const employerId of ['1', 1.5, 0, -1]) {
                await request(ctx.server)
                    .post(path)
                    .send({ ...input(1), employer_id: employerId })
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toContain(
                            typeof employerId === 'string' || employerId === 1.5
                                ? 'employer_id must be an integer number'
                                : 'employer_id must be a positive number',
                        ),
                    );
            }
            expect(await ctx.db.getRepository(JobPosition).count()).toBe(0);
        });
    });

    describe('read', () => {
        it('returns a position by ID', async () => {
            const saved = await position();
            const response = await request(ctx.server)
                .get(`${path}/${saved.id}`)
                .expect(HttpStatus.OK);
            expect(response.body).toEqual({
                id: saved.id,
                ...input(saved.employer_id),
                approved: false,
            });
        });

        it('lists approved positions but excludes unapproved IDs', async () => {
            const approved = await position(true);
            const pending = await position();
            const response = await request(ctx.server)
                .get(path)
                .expect(HttpStatus.OK);
            expect(response.body).toContainEqual({
                id: approved.id,
                ...input(approved.employer_id),
                approved: true,
            });
            expect(response.body).not.toContainEqual(
                expect.objectContaining({ id: pending.id }),
            );
        });

        it('rejects malformed IDs and returns 404 for a missing position', async () => {
            await request(ctx.server)
                .get(`${path}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .get(`${path}/${missingId}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobPosition with id ${missingId} not found`,
                    ),
                );
        });
    });

    describe('update', () => {
        it('updates title', async () => {
            const saved = await position();
            await request(ctx.server)
                .patch(`${path}/${saved.id}`)
                .send({ title: 'Senior Engineer' })
                .expect(HttpStatus.NO_CONTENT);
            const updated = await ctx.db
                .getRepository(JobPosition)
                .findOneOrFail({
                    where: { id: saved.id },
                    relations: { employer: true },
                });
            expect(updated).toMatchObject({
                ...input(saved.employer_id),
                title: 'Senior Engineer',
                approved: false,
                employer: { id: saved.employer_id },
            });
        });

        it('rejects invalid fields and unknown IDs', async () => {
            const saved = await position();
            for (const [inputBody, message] of [
                [
                    { title: 'x' },
                    'title must be longer than or equal to 2 characters',
                ],
                [{ employer_id: 1 }, 'property employer_id should not exist'],
            ]) {
                await request(ctx.server)
                    .patch(`${path}/${saved.id}`)
                    .send(inputBody)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toContain(message),
                    );
            }
            await request(ctx.server)
                .patch(`${path}/nope`)
                .send({ title: 'New title' })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .patch(`${path}/${missingId}`)
                .send({ title: 'New title' })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobPosition with id ${missingId} not found`,
                    ),
                );
            expect(
                await ctx.db
                    .getRepository(JobPosition)
                    .findOneByOrFail({ id: saved.id }),
            ).toMatchObject(input(saved.employer_id));
        });
    });

    describe('approve', () => {
        it('approves a position', async () => {
            const saved = await position();
            await request(ctx.server)
                .patch(`${path}/${saved.id}/approve`)
                .expect(HttpStatus.NO_CONTENT);
            expect(
                await ctx.db
                    .getRepository(JobPosition)
                    .findOneByOrFail({ id: saved.id }),
            ).toMatchObject({ employer_id: saved.employer_id, approved: true });
        });

        it('rejects malformed IDs and returns 404 for missing positions', async () => {
            await request(ctx.server)
                .patch(`${path}/nope/approve`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .patch(`${path}/${missingId}/approve`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobPosition with id ${missingId} not found`,
                    ),
                );
        });
    });

    describe('delete', () => {
        it('deletes a position', async () => {
            const saved = await position();
            await request(ctx.server)
                .delete(`${path}/${saved.id}`)
                .expect(HttpStatus.NO_CONTENT);
            expect(
                await ctx.db
                    .getRepository(JobPosition)
                    .findOneBy({ id: saved.id }),
            ).toBeNull();
        });

        it('rejects malformed IDs and returns 404 for missing positions', async () => {
            await request(ctx.server)
                .delete(`${path}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .delete(`${path}/${missingId}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobPosition with id ${missingId} not found`,
                    ),
                );
        });
    });
});
