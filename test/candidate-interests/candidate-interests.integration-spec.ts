import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { itEnforcesRoles } from '../helpers/authorization';
import { Employer } from '../../src/employers/employer.entity';
import { EmploerVerificiationStatus } from '../../src/employers/enums/emploer-verification-status.enum';
import { CandidateInterest } from '../../src/employer-to-candidate-interests/candidate-interest.entity';
import { CV } from '../../src/CVs/cv.entity';
import {
    AuthenticatedRequest,
    DatabaseTestContext,
} from '../helpers/database';

describe('CandidateInterestController (IT)', () => {
    const path = '/candidate-interests';
    const missingId = 2147483647;
    let ctx: DatabaseTestContext;
    let request: AuthenticatedRequest;

    beforeEach(async () => {
        ctx = new DatabaseTestContext();
        await ctx.start();
        request = await ctx.requestAs(UserRole.ADMIN);
    }, 30_000);
    afterEach(async () => ctx.close(), 30_000);

    async function fixture(isActive = true) {
        const { candidateId, cvId } = await ctx.candidateAndCv(
            await ctx.user(),
        );
        const employer = await ctx.db.getRepository(Employer).save({
            user: await ctx.user(),
            verificationStatus: EmploerVerificiationStatus.PENDING_VERIFICATION,
        });
        const interest = await ctx.db.getRepository(CandidateInterest).save({
            employer,
            cv: { id: cvId },
            isActive,
        });
        return { candidateId, cvId, employer, interest };
    }

    function dto(
        id: number,
        employerId: number,
        cvId: number,
        isActive = true,
    ) {
        return { id, employer_id: employerId, cv_id: cvId, isActive };
    }

    describe('authorization', () => {
        const allowed = [UserRole.ADMIN, UserRole.EMPLOYER];

        itEnforcesRoles(
            () => ctx,
            [
                ['post', path, allowed],
                ['get', path, allowed],
                ['get', `${path}/employer/${missingId}`, allowed],
                ['get', `${path}/candidate/${missingId}`, allowed],
                ['get', `${path}/${missingId}`, allowed],
                ['patch', `${path}/${missingId}`, allowed],
                ['delete', `${path}/${missingId}`, allowed],
            ],
        );

        it('should let an employer read an interest', async () => {
            const { interest, employer, cvId } = await fixture();
            const asEmployer = await ctx.requestAs(UserRole.EMPLOYER);

            await asEmployer(ctx.server)
                .get(`${path}/${interest.id}`)
                .expect(HttpStatus.OK, dto(interest.id, employer.id, cvId));
        });

        it('should keep the interest active when a candidate tries to delete it', async () => {
            const { interest } = await fixture();
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            await asCandidate(ctx.server)
                .delete(`${path}/${interest.id}`)
                .expect(HttpStatus.FORBIDDEN);

            expect(
                await ctx.db
                    .getRepository(CandidateInterest)
                    .findOneByOrFail({ id: interest.id }),
            ).toMatchObject({ isActive: true });
        });
    });

    describe('create', () => {
        it('creates an active interest even when false (this behavior should be changed !!!) is submitted', async () => {
            const { cvId } = await ctx.candidateAndCv(await ctx.user());
            const employer = await ctx.db.getRepository(Employer).save({
                user: await ctx.user(),
                verificationStatus:
                    EmploerVerificiationStatus.PENDING_VERIFICATION,
            });
            const response = await request(ctx.server)
                .post(path)
                .send({
                    employer_id: employer.id,
                    cv_id: cvId,
                    isActive: false,
                })
                .expect(HttpStatus.CREATED);
            expect(response.body).toEqual(
                dto(expect.any(Number), employer.id, cvId),
            );
            const saved = await ctx.db
                .getRepository(CandidateInterest)
                .findOneOrFail({
                    where: { id: response.body.id },
                    relations: { employer: true, cv: true },
                });
            expect(saved).toMatchObject({
                isActive: true,
                employer: { id: employer.id },
                cv: { id: cvId },
            });
        });

        it('rejects when validation fails for invalid IDs, missing fields and non-boolean activity', async () => {
            for (const [inputBody, message] of [
                [
                    { employer_id: '1', cv_id: 1, isActive: true },
                    'employer_id must be an integer number',
                ],
                [
                    { employer_id: 1, cv_id: 0, isActive: true },
                    'cv_id must be a positive number',
                ],
                [
                    { employer_id: 1, cv_id: 1, isActive: 'false' },
                    'isActive must be a boolean value',
                ],
                [
                    { employer_id: 1, cv_id: 1 },
                    'isActive must be a boolean value',
                ],
            ])
                await request(ctx.server)
                    .post(path)
                    .send(inputBody)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toContain(message),
                    );
            expect(await ctx.db.getRepository(CandidateInterest).count()).toBe(
                0,
            );
        });
    });

    describe('read', () => {
        it('returns an interest by ID including inactive interests', async () => {
            const { interest, employer, cvId } = await fixture(false);
            const response = await request(ctx.server)
                .get(`${path}/${interest.id}`)
                .expect(HttpStatus.OK);
            expect(response.body).toEqual(
                dto(interest.id, employer.id, cvId, false),
            );
        });

        it('lists only active interests', async () => {
            const active = await fixture();
            const inactive = await fixture(false);
            const response = await request(ctx.server)
                .get(path)
                .expect(HttpStatus.OK);
            expect(response.body).toContainEqual(
                dto(active.interest.id, active.employer.id, active.cvId),
            );
            expect(response.body).not.toContainEqual(
                expect.objectContaining({ id: inactive.interest.id }),
            );
        });

        it('filters active interests by employer and candidate IDs', async () => {
            const selected = await fixture();
            const other = await fixture();
            const inactive = await fixture(false);
            for (const filter of [
                `employer/${selected.employer.id}`,
                `candidate/${selected.candidateId}`,
            ]) {
                const response = await request(ctx.server)
                    .get(`${path}/${filter}`)
                    .expect(HttpStatus.OK);
                expect(response.body).toContainEqual(
                    dto(
                        selected.interest.id,
                        selected.employer.id,
                        selected.cvId,
                    ),
                );
                expect(response.body).not.toContainEqual(
                    expect.objectContaining({ id: other.interest.id }),
                );
                expect(response.body).not.toContainEqual(
                    expect.objectContaining({ id: inactive.interest.id }),
                );
            }
            for (const filter of [
                `employer/${inactive.employer.id}`,
                `candidate/${inactive.candidateId}`,
            ]) {
                const response = await request(ctx.server)
                    .get(`${path}/${filter}`)
                    .expect(HttpStatus.OK);
                expect(response.body).not.toContainEqual(
                    expect.objectContaining({ id: inactive.interest.id }),
                );
            }
        });

        it('Negative cases - rejects malformed IDs and returns 404 for a missing interest', async () => {
            for (const suffix of ['nope', 'employer/nope', 'candidate/nope']) {
                await request(ctx.server)
                    .get(`${path}/${suffix}`)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toBe(
                            'Validation failed (numeric string is expected)',
                        ),
                    );
            }
            await request(ctx.server)
                .get(`${path}/${missingId}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `CandidateInterest with id ${missingId} not found`,
                    ),
                );
            for (const filter of [
                `employer/${missingId}`,
                `candidate/${missingId}`,
            ]) {
                expect(
                    (
                        await request(ctx.server)
                            .get(`${path}/${filter}`)
                            .expect(HttpStatus.OK)
                    ).body,
                ).toEqual([]);
            }
        });
    });

    describe('update', () => {
        it('deactivates an interest', async () => {
            const { interest, employer, cvId } = await fixture();
            await request(ctx.server)
                .patch(`${path}/${interest.id}`)
                .send({ isActive: false })
                .expect(HttpStatus.NO_CONTENT);
            const saved = await ctx.db
                .getRepository(CandidateInterest)
                .findOneOrFail({
                    where: { id: interest.id },
                    relations: { employer: true, cv: true },
                });
            expect(saved).toMatchObject({
                isActive: false,
                employer: { id: employer.id },
                cv: { id: cvId },
            });
            expect(
                (
                    await request(ctx.server)
                        .get(`${path}/${interest.id}`)
                        .expect(HttpStatus.OK)
                ).body,
            ).toEqual(dto(interest.id, employer.id, cvId, false));
        });

        it('Negative cases - rejects invalid bodies and unknown IDs', async () => {
            const { interest, employer, cvId } = await fixture();
            for (const [inputBody, message] of [
                [{}, 'isActive must be a boolean value'],
                [{ isActive: 'false' }, 'isActive must be a boolean value'],
                [
                    { isActive: false, cv_id: 1 },
                    'property cv_id should not exist',
                ],
            ]) {
                await request(ctx.server)
                    .patch(`${path}/${interest.id}`)
                    .send(inputBody)
                    .expect(HttpStatus.BAD_REQUEST)
                    .expect(({ body }) =>
                        expect(body.message).toContain(message),
                    );
            }
            await request(ctx.server)
                .patch(`${path}/nope`)
                .send({ isActive: false })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .patch(`${path}/${missingId}`)
                .send({ isActive: false })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `CandidateInterest with id ${missingId} not found`,
                    ),
                );
            expect(
                await ctx.db.getRepository(CandidateInterest).findOneOrFail({
                    where: { id: interest.id },
                    relations: { employer: true, cv: true },
                }),
            ).toMatchObject({
                isActive: true,
                employer: { id: employer.id },
                cv: { id: cvId },
            });
        });
    });

    describe('delete', () => {
        it('deletes the interest but preserves both related records', async () => {
            const { interest, employer, cvId } = await fixture();
            await request(ctx.server)
                .delete(`${path}/${interest.id}`)
                .expect(HttpStatus.NO_CONTENT);
            expect(
                await ctx.db
                    .getRepository(CandidateInterest)
                    .findOneBy({ id: interest.id }),
            ).toBeNull();
            expect(
                await ctx.db
                    .getRepository(Employer)
                    .existsBy({ id: employer.id }),
            ).toBe(true);
            expect(await ctx.db.getRepository(CV).existsBy({ id: cvId })).toBe(
                true,
            );
            await request(ctx.server)
                .get(`${path}/${interest.id}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `CandidateInterest with id ${interest.id} not found`,
                    ),
                );
        });

        it('Negative cases - rejects malformed IDs and returns 404 for missing interests', async () => {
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
                        `CandidateInterest with id ${missingId} not found`,
                    ),
                );
        });
    });
});
