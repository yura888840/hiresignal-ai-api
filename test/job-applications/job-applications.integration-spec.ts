import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { itEnforcesRoles } from '../helpers/authorization';
import { CV } from '../../src/CVs/cv.entity';
import { Employer } from '../../src/employers/employer.entity';
import { EmploerVerificiationStatus } from '../../src/employers/enums/emploer-verification-status.enum';
import { JobApplication } from '../../src/job-applications/job-application.entity';
import { JobApplicationStatus as Status } from '../../src/job-applications/enums/job-application-status.enum';
import { JobPosition } from '../../src/job-positions/job-position.entity';
import {
    AuthenticatedRequest,
    DatabaseTestContext,
} from '../helpers/database';

describe('JobApplicationController (IT)', () => {
    const path = '/job-applications';
    const missingId = 2147483647;
    let ctx: DatabaseTestContext;
    let request: AuthenticatedRequest;

    beforeEach(async () => {
        ctx = new DatabaseTestContext();
        await ctx.start();
        request = await ctx.requestAs(UserRole.ADMIN);
    }, 30_000);

    afterEach(async () => ctx.close(), 30_000);

    async function prerequisites() {
        const { cvId } = await ctx.candidateAndCv(await ctx.user());
        const employer = await ctx.db.getRepository(Employer).save({
            user: await ctx.user(),
            verificationStatus: EmploerVerificiationStatus.PENDING_VERIFICATION,
        });
        const position = await ctx.db.getRepository(JobPosition).save({
            employer_id: employer.id,
            title: 'Engineer',
            desc: 'A'.repeat(100),
            location: 'Remote',
            salary: '100',
            requirements: 'TypeScript',
            approved: false,
        });
        return { cvId, employer, position };
    }

    async function fixture(status = Status.DRAFT) {
        const related = await prerequisites();
        const application = await ctx.db.getRepository(JobApplication).save({
            cv_id: related.cvId,
            position_id: related.position.id,
            status,
        });
        return { ...related, application };
    }

    function dto(id: number, cvId: number, positionId: number, status: Status) {
        return {
            id,
            cv_id: cvId,
            position_id: positionId,
            status,
        };
    }

    describe('authorization', () => {
        const everyone = Object.values(UserRole);
        const candidates = [UserRole.ADMIN, UserRole.CANDIDATE];
        const employers = [UserRole.ADMIN, UserRole.EMPLOYER];

        itEnforcesRoles(
            () => ctx,
            [
                ['post', path, everyone],
                ['get', path, everyone],
                ['get', `${path}/${missingId}`, everyone],
                ['get', `${path}/employer/${missingId}`, everyone],
                ['patch', `${path}/${missingId}`, candidates],
                ['patch', `${path}/${missingId}/approve`, employers],
                ['delete', `${path}/${missingId}`, candidates],
            ],
        );

        it('should let a candidate read an application', async () => {
            const { application, cvId, position } = await fixture();
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            await asCandidate(ctx.server)
                .get(`${path}/${application.id}`)
                .expect(
                    HttpStatus.OK,
                    dto(application.id, cvId, position.id, Status.DRAFT),
                );
        });

        it('should keep the status when a candidate tries to approve', async () => {
            const { application } = await fixture(Status.APPLIED);
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            await asCandidate(ctx.server)
                .patch(`${path}/${application.id}/approve`)
                .expect(HttpStatus.FORBIDDEN);

            expect(
                await ctx.db
                    .getRepository(JobApplication)
                    .findOneByOrFail({ id: application.id }),
            ).toMatchObject({ status: Status.APPLIED });
        });
    });

    describe('create', () => {
        it('creates a draft even when APPLIED is submitted', async () => {
            const { cvId, position } = await prerequisites();
            const response = await request(ctx.server)
                .post(path)
                .send({
                    cv_id: cvId,
                    position_id: position.id,
                    status: Status.APPLIED,
                })
                .expect(HttpStatus.CREATED);

            expect(response.body).toEqual(
                dto(expect.any(Number), cvId, position.id, Status.DRAFT),
            );

            const saved = await ctx.db
                .getRepository(JobApplication)
                .findOneOrFail({
                    where: { id: response.body.id },
                    relations: { cv: true, position: true },
                });
            expect(saved).toMatchObject({
                cv_id: cvId,
                position_id: position.id,
                cv: { id: cvId },
                position: { id: position.id },
                status: Status.DRAFT,
            });
        });

        it('Negative cases - rejects invalid IDs, statuses and missing fields', async () => {
            for (const [inputBody, message] of [
                [
                    { cv_id: '1', position_id: 1, status: Status.APPLIED },
                    'cv_id must be an integer number',
                ],
                [
                    { cv_id: 1, position_id: 0, status: Status.APPLIED },
                    'position_id must be a positive number',
                ],
                [
                    { cv_id: 1, position_id: 1, status: 'invalid' },
                    'status must be one of the following values',
                ],
                [
                    { cv_id: 1, position_id: 1 },
                    'status must be one of the following values',
                ],
            ])
                await request(ctx.server)
                    .post(path)
                    .send(inputBody)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toEqual(
                            expect.arrayContaining([
                                expect.stringContaining(message),
                            ]),
                        ),
                    );

            expect(await ctx.db.getRepository(JobApplication).count()).toBe(0);
        });
    });

    describe('read', () => {
        it('returns a draft application by ID', async () => {
            const { application, cvId, position } = await fixture();
            const response = await request(ctx.server)
                .get(`${path}/${application.id}`)
                .expect(HttpStatus.OK);

            expect(response.body).toEqual(
                dto(application.id, cvId, position.id, Status.DRAFT),
            );
        });

        it('lists only applied applications', async () => {
            const applied = await fixture(Status.APPLIED);
            const draft = await fixture();
            const declined = await fixture(Status.DECLINED);

            const response = await request(ctx.server)
                .get(path)
                .expect(HttpStatus.OK);
            expect(response.body).toContainEqual(
                dto(
                    applied.application.id,
                    applied.cvId,
                    applied.position.id,
                    Status.APPLIED,
                ),
            );

            for (const excluded of [draft, declined])
                expect(response.body).not.toContainEqual(
                    expect.objectContaining({ id: excluded.application.id }),
                );
        });

        it('filters applied applications by employer ID', async () => {
            const selected = await fixture(Status.APPLIED);
            const other = await fixture(Status.APPLIED);
            const draft = await fixture();

            await ctx.db
                .getRepository(JobPosition)
                .update(
                    { id: draft.position.id },
                    { employer_id: selected.employer.id },
                );

            const response = await request(ctx.server)
                .get(`${path}/employer/${selected.employer.id}`)
                .expect(HttpStatus.OK);
            expect(response.body).toContainEqual(
                dto(
                    selected.application.id,
                    selected.cvId,
                    selected.position.id,
                    Status.APPLIED,
                ),
            );

            for (const excluded of [other, draft])
                expect(response.body).not.toContainEqual(
                    expect.objectContaining({ id: excluded.application.id }),
                );
        });

        it('rejects malformed IDs and returns 404 for a missing application', async () => {
            await request(ctx.server)
                .get(`${path}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );

            await request(ctx.server)
                .get(`${path}/employer/nope`)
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
                        `JobApplication with id ${missingId} not found`,
                    ),
                );

            expect(
                (
                    await request(ctx.server)
                        .get(`${path}/employer/${missingId}`)
                        .expect(HttpStatus.OK)
                ).body,
            ).toEqual([]);
        });
    });

    describe('update', () => {
        it('updates status', async () => {
            const { application, cvId, position } = await fixture();
            await request(ctx.server)
                .patch(`${path}/${application.id}`)
                .send({ status: Status.DECLINED })
                .expect(HttpStatus.NO_CONTENT);

            const saved = await ctx.db
                .getRepository(JobApplication)
                .findOneOrFail({
                    where: { id: application.id },
                    relations: { cv: true, position: true },
                });

            expect(saved).toMatchObject({
                status: Status.DECLINED,
                cv_id: cvId,
                position_id: position.id,
                cv: { id: cvId },
                position: { id: position.id },
            });
        });

        it('Negative cases - rejects invalid bodies and unknown IDs', async () => {
            const { application, cvId, position } = await fixture();

            for (const [inputBody, message] of [
                [{}, 'status must be one of the following values'],
                [
                    { status: 'invalid' },
                    'status must be one of the following values',
                ],
                [
                    { status: Status.APPLIED, cv_id: 1 },
                    'property cv_id should not exist',
                ],
            ]) {
                await request(ctx.server)
                    .patch(`${path}/${application.id}`)
                    .send(inputBody)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toEqual(
                            expect.arrayContaining([
                                expect.stringContaining(message),
                            ]),
                        ),
                    );
            }
            await request(ctx.server)
                .patch(`${path}/nope`)
                .send({ status: Status.APPLIED })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );

            await request(ctx.server)
                .patch(`${path}/${missingId}`)
                .send({ status: Status.APPLIED })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobApplication with id ${missingId} not found`,
                    ),
                );

            expect(
                await ctx.db
                    .getRepository(JobApplication)
                    .findOneByOrFail({ id: application.id }),
            ).toMatchObject({
                status: Status.DRAFT,
                cv_id: cvId,
                position_id: position.id,
            });
        });
    });

    describe('approve', () => {
        it('marks an application as applied', async () => {
            const { application, cvId, position } = await fixture(
                Status.DECLINED,
            );

            await request(ctx.server)
                .patch(`${path}/${application.id}/approve`)
                .expect(HttpStatus.NO_CONTENT);

            expect(
                await ctx.db
                    .getRepository(JobApplication)
                    .findOneByOrFail({ id: application.id }),
            ).toMatchObject({
                cv_id: cvId,
                position_id: position.id,
                status: Status.APPLIED,
            });

            expect(
                (
                    await request(ctx.server)
                        .get(`${path}/${application.id}`)
                        .expect(HttpStatus.OK)
                ).body,
            ).toEqual(dto(application.id, cvId, position.id, Status.APPLIED));
        });

        it('rejects malformed IDs and returns 404 for missing applications', async () => {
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
                        `JobApplication with id ${missingId} not found`,
                    ),
                );
        });
    });

    describe('delete', () => {
        it('deletes the application', async () => {
            const { application, cvId, position } = await fixture();

            await request(ctx.server)
                .delete(`${path}/${application.id}`)
                .expect(HttpStatus.NO_CONTENT);
            expect(
                await ctx.db
                    .getRepository(JobApplication)
                    .findOneBy({ id: application.id }),
            ).toBeNull();

            expect(await ctx.db.getRepository(CV).existsBy({ id: cvId })).toBe(
                true,
            );

            expect(
                await ctx.db
                    .getRepository(JobPosition)
                    .existsBy({ id: position.id }),
            ).toBe(true);

            await request(ctx.server)
                .get(`${path}/${application.id}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `JobApplication with id ${application.id} not found`,
                    ),
                );
        });

        it('rejects malformed IDs and returns 404 for missing applications', async () => {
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
                        `JobApplication with id ${missingId} not found`,
                    ),
                );
        });
    });
});
