import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { itEnforcesRoles } from '../helpers/authorization';
import { Candidate } from '../../src/candidates/candidate.entity';
import { CandidateStatus } from '../../src/candidates/enums/candidate-status.enum';
import { CV } from '../../src/CVs/cv.entity';
import { CVApprovalStatus } from '../../src/CVs/enum/cv-approval-status.enum';
import {
    AuthenticatedRequest,
    DatabaseTestContext,
} from '../helpers/database';

describe('CvsController (IT)', () => {
    const RESOURCE_NAME = '/cvs';
    let ctx: DatabaseTestContext;
    let request: AuthenticatedRequest;

    beforeEach(async () => {
        ctx = new DatabaseTestContext();
        await ctx.start();
        request = await ctx.requestAs(UserRole.ADMIN);
    }, 30_000);

    afterEach(async () => {
        await ctx.close();
    }, 30_000);

    async function candidateWithoutCv() {
        const user = await ctx.user();
        const candidate = await ctx.db.getRepository(Candidate).save({
            user_id: user.id,
            cv_id: null,
            status: CandidateStatus.ACTIVE,
        });

        return { user, candidate };
    }

    function cvDto(
        id: number,
        candidateId: number,
        approvalStatus: CVApprovalStatus = CVApprovalStatus.IN_REVIEW,
        skills = 'TypeScript',
    ) {
        return {
            id,
            candidate_id: candidateId,
            desiredPosition: 'Engineer',
            skills,
            experience: 'Experience',
            approvalStatus,
        };
    }

    describe('authorization', () => {
        const allowed = [UserRole.ADMIN, UserRole.CANDIDATE];

        itEnforcesRoles(
            () => ctx,
            [
                ['post', RESOURCE_NAME, allowed],
                ['get', RESOURCE_NAME, allowed],
                ['get', `${RESOURCE_NAME}/999999`, allowed],
                ['get', `${RESOURCE_NAME}/user/999999`, allowed],
                ['patch', `${RESOURCE_NAME}/999999`, allowed],
                ['patch', `${RESOURCE_NAME}/999999/approve`, allowed],
                ['delete', `${RESOURCE_NAME}/999999`, allowed],
            ],
        );

        it('should let a candidate read a CV', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );
            const asCandidate = await ctx.requestAs(UserRole.CANDIDATE);

            await asCandidate(ctx.server)
                .get(`${RESOURCE_NAME}/${cvId}`)
                .expect(HttpStatus.OK, cvDto(cvId, candidateId));
        });

        it('should keep the CV when an employer tries to delete it', async () => {
            const { cvId } = await ctx.candidateAndCv(await ctx.user());
            const asEmployer = await ctx.requestAs(UserRole.EMPLOYER);

            await asEmployer(ctx.server)
                .delete(`${RESOURCE_NAME}/${cvId}`)
                .expect(HttpStatus.FORBIDDEN);

            expect(await ctx.db.getRepository(CV).existsBy({ id: cvId })).toBe(
                true,
            );
        });
    });

    describe('create', () => {
        it('should create a CV and link it to its candidate', async () => {
            const { candidate } = await candidateWithoutCv();
            const saveDto = {
                candidate_id: candidate.id,
                desiredPosition: 'Engineer',
                skills: 'TypeScript',
                experience: 'Experience',
            };

            const response = await request(ctx.server)
                .post(RESOURCE_NAME)
                .send(saveDto)
                .expect(HttpStatus.CREATED);

            expect(response.body).toEqual(
                expect.objectContaining({
                    id: expect.any(Number),
                    ...saveDto,
                    approvalStatus: CVApprovalStatus.IN_REVIEW,
                }),
            );

            const savedCv = await ctx.db
                .getRepository(CV)
                .findOneByOrFail({ id: response.body.id });
            expect(savedCv).toMatchObject({
                candidate_id: candidate.id,
                desiredPosition: saveDto.desiredPosition,
                skills: saveDto.skills,
                experience: saveDto.experience,
                approvalStatus: CVApprovalStatus.IN_REVIEW,
            });
            expect(
                await ctx.db
                    .getRepository(Candidate)
                    .findOneByOrFail({ id: candidate.id }),
            ).toMatchObject({ cv_id: savedCv.id });
        });

        it('should return 409 when the candidate already has a CV', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );

            await request(ctx.server)
                .post(RESOURCE_NAME)
                .send({
                    candidate_id: candidateId,
                    desiredPosition: 'Engineer',
                    skills: 'TypeScript',
                    experience: 'Experience',
                })
                .expect(HttpStatus.CONFLICT)
                .expect(({ body }) =>
                    expect(body.message).toBe('Candidate already has a CV'),
                );

            expect(
                await ctx.db
                    .getRepository(CV)
                    .countBy({ candidate_id: candidateId }),
            ).toBe(1);
            expect(await ctx.db.getRepository(CV).existsBy({ id: cvId })).toBe(
                true,
            );
        });

        it('should return 404 when the candidate does not exist', async () => {
            const candidateId = 999999;

            await request(ctx.server)
                .post(RESOURCE_NAME)
                .send({
                    candidate_id: candidateId,
                    desiredPosition: 'Engineer',
                    skills: 'TypeScript',
                    experience: 'Experience',
                })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Candidate with id ${candidateId} not found`,
                    ),
                );

            expect(
                await ctx.db
                    .getRepository(CV)
                    .countBy({ candidate_id: candidateId }),
            ).toBe(0);
        });

        it('should reject invalid candidate IDs and incomplete request bodies', async () => {
            const { candidate } = await candidateWithoutCv();
            const validFields = {
                desiredPosition: 'Engineer',
                skills: 'TypeScript',
                experience: 'Experience',
            };

            await request(ctx.server)
                .post(RESOURCE_NAME)
                .send({ candidate_id: -1, ...validFields })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toContain('Invalid candidate ID'),
                );
            await request(ctx.server)
                .post(RESOURCE_NAME)
                .send({
                    candidate_id: candidate.id,
                    desiredPosition: validFields.desiredPosition,
                    skills: validFields.skills,
                })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toContain(
                        'experience must be a string',
                    ),
                );
            await request(ctx.server)
                .post(RESOURCE_NAME)
                .send({ candidate_id: candidate.id, ...validFields, skills: 1 })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toContain('skills must be a string'),
                );
            expect(
                await ctx.db
                    .getRepository(CV)
                    .countBy({ candidate_id: candidate.id }),
            ).toBe(0);
            expect(
                (
                    await ctx.db
                        .getRepository(Candidate)
                        .findOneByOrFail({ id: candidate.id })
                ).cv_id,
            ).toBeNull();
        });
    });

    describe('read', () => {
        it('should return approved CVs and omit CVs still in review', async () => {
            const approved = await ctx.candidateAndCv(await ctx.user());
            const inReview = await ctx.candidateAndCv(await ctx.user());
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/${approved.cvId}/approve`)
                .expect(HttpStatus.NO_CONTENT);

            const response = await request(ctx.server)
                .get(RESOURCE_NAME)
                .expect(HttpStatus.OK);

            expect(response.body).toContainEqual(
                cvDto(
                    approved.cvId,
                    approved.candidateId,
                    CVApprovalStatus.APPROVED,
                ),
            );
            expect(response.body).not.toContainEqual(
                expect.objectContaining({ id: inReview.cvId }),
            );
        });

        it('should return a CV by ID', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );

            const response = await request(ctx.server)
                .get(`${RESOURCE_NAME}/${cvId}`)
                .expect(HttpStatus.OK);

            expect(response.body).toEqual(cvDto(cvId, candidateId));
        });

        it('should return a CV by its candidate user ID', async () => {
            const user = await ctx.user();
            const { candidateId, cvId } = await ctx.candidateAndCv(user);

            const response = await request(ctx.server)
                .get(`${RESOURCE_NAME}/user/${user.id}`)
                .expect(HttpStatus.OK);

            expect(response.body).toEqual(cvDto(cvId, candidateId));
        });

        it('should reject invalid IDs, return 404 for a missing CV, and return an empty response for an unknown user', async () => {
            await request(ctx.server)
                .get(`${RESOURCE_NAME}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .get(`${RESOURCE_NAME}/user/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .get(`${RESOURCE_NAME}/999999`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe('CV with id 999999 not found'),
                );
            await request(ctx.server)
                .get(`${RESOURCE_NAME}/user/999999`)
                .expect(HttpStatus.OK)
                .expect((response) => expect(response.text).toBe(''));
        });
    });

    // after update - it should again change status to IN_REVIEW
    describe('update', () => {
        it('should update CV fields', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );

            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/${cvId}`)
                .send({ desiredPosition: 'Backend Engineer', skills: 'NestJS' })
                .expect(HttpStatus.NO_CONTENT);

            expect(
                await ctx.db.getRepository(CV).findOneByOrFail({ id: cvId }),
            ).toMatchObject({
                candidate_id: candidateId,
                desiredPosition: 'Backend Engineer',
                skills: 'NestJS',
                experience: 'Experience',
                approvalStatus: CVApprovalStatus.IN_REVIEW,
            });
        });

        it('should reject invalid IDs, unknown fields, and missing CVs', async () => {
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/nope`)
                .send({ skills: 'NestJS' })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/999999`)
                .send({ skills: 'NestJS' })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe('CV with id 999999 not found'),
                );

            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/${cvId}`)
                .send({ candidate_id: 123 })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toContain(
                        'property candidate_id should not exist',
                    ),
                );
            expect(
                await ctx.db.getRepository(CV).findOneByOrFail({ id: cvId }),
            ).toMatchObject({
                candidate_id: candidateId,
                skills: 'TypeScript',
            });
        });
    });

    describe('approve', () => {
        it('should approve a CV', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );

            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/${cvId}/approve`)
                .expect(HttpStatus.NO_CONTENT);

            expect(
                await ctx.db.getRepository(CV).findOneByOrFail({ id: cvId }),
            ).toMatchObject({
                candidate_id: candidateId,
                approvalStatus: CVApprovalStatus.APPROVED,
            });
        });

        it('should reject invalid IDs and return 404 for a missing CV', async () => {
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/nope/approve`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .patch(`${RESOURCE_NAME}/999999/approve`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe('CV with id 999999 not found'),
                );
        });
    });

    describe('delete', () => {
        it('should delete a CV and unlink it from its candidate', async () => {
            const { candidateId, cvId } = await ctx.candidateAndCv(
                await ctx.user(),
            );

            await request(ctx.server)
                .delete(`${RESOURCE_NAME}/${cvId}`)
                .expect(HttpStatus.NO_CONTENT);

            expect(await ctx.db.getRepository(CV).existsBy({ id: cvId })).toBe(
                false,
            );
            expect(
                await ctx.db
                    .getRepository(Candidate)
                    .findOneByOrFail({ id: candidateId }),
            ).toMatchObject({ cv_id: null });
            await request(ctx.server)
                .get(`${RESOURCE_NAME}/${cvId}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(`CV with id ${cvId} not found`),
                );
        });

        it('should reject invalid IDs and return 404 for a missing CV', async () => {
            await request(ctx.server)
                .delete(`${RESOURCE_NAME}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
            await request(ctx.server)
                .delete(`${RESOURCE_NAME}/999999`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe('CV with id 999999 not found'),
                );
        });
    });
});
