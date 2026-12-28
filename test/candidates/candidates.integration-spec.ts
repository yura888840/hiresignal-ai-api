import request from 'supertest';
import { DatabaseTestContext } from '../helpers/database';
import { Candidate } from '../../src/candidates/candidate.entity';
import { CandidateStatus } from '../../src/candidates/enums/candidate-status.enum';
import { CV } from '../../src/CVs/cv.entity';
import { CVApprovalStatus } from '../../src/CVs/enum/cv-approval-status.enum';

describe('CandidatesController (IT)', () => {
    const ctx = new DatabaseTestContext();

    beforeAll(() => ctx.start());
    afterAll(() => ctx.close());

    describe('create', () => {
        it('creates a candidate without a CV and links a subsequently created CV', async () => {
            const user = await ctx.user();
            const candidateResponse = await request(ctx.server)
                .post('/candidates')
                .send({ user_id: user.id })
                .expect(201);
            const candidateId: number = candidateResponse.body.id;
            expect(candidateResponse.body).toEqual({
                id: candidateId,
                user_id: user.id,
                status: CandidateStatus.WAITING_FOR_VERIFICATION,
            });
            expect(candidateId).toEqual(expect.any(Number));
            const candidates = ctx.db.getRepository(Candidate);
            expect(
                (await candidates.findOneByOrFail({ id: candidateId })).cv_id,
            ).toBeNull();

            const cvInput = {
                candidate_id: candidateId,
                desiredPosition: 'Engineer',
                skills: 'TypeScript',
                experience: 'Experience',
            };
            const cvResponse = await request(ctx.server)
                .post('/cvs')
                .send(cvInput)
                .expect(201);
            const cvId: number = cvResponse.body.id;
            expect(cvId).toEqual(expect.any(Number));
            expect(cvResponse.body).toEqual({
                id: cvId,
                ...cvInput,
                approvalStatus: CVApprovalStatus.IN_REVIEW,
            });
            expect(
                (await candidates.findOneByOrFail({ id: candidateId })).cv_id,
            ).toBe(cvId);
            expect(
                (await ctx.db.getRepository(CV).findOneByOrFail({ id: cvId }))
                    .candidate_id,
            ).toBe(candidateId);
            await request(ctx.server)
                .get(`/cvs/${cvId}`)
                .expect(200, cvResponse.body);
            await request(ctx.server)
                .patch(`/candidates/${candidateId}/activate`)
                .expect(204);
            await request(ctx.server)
                .get(`/candidates/${candidateId}`)
                .expect(200, {
                    id: candidateId,
                    user_id: user.id,
                    cv_id: cvId,
                    status: CandidateStatus.ACTIVE,
                });

            await request(ctx.server).post('/cvs').send(cvInput).expect(409);
            expect(
                await ctx.db
                    .getRepository(CV)
                    .countBy({ candidate_id: candidateId }),
            ).toBe(1);
            expect(
                (await candidates.findOneByOrFail({ id: candidateId })).cv_id,
            ).toBe(cvId);

            await request(ctx.server).delete(`/cvs/${cvId}`).expect(204);
            expect(
                (await candidates.findOneByOrFail({ id: candidateId })).cv_id,
            ).toBeNull();
            expect(
                await ctx.db.getRepository(CV).findOneBy({ id: cvId }),
            ).toBeNull();
            await request(ctx.server)
                .get(`/candidates/${candidateId}`)
                .expect(200, {
                    id: candidateId,
                    user_id: user.id,
                    status: CandidateStatus.ACTIVE,
                });
        });

        it('rolls back the CV insert if linking the candidate fails', async () => {
            const user = await ctx.user();
            const response = await request(ctx.server)
                .post('/candidates')
                .send({ user_id: user.id })
                .expect(201);
            const candidateId: number = response.body.id;
            const metadata = ctx.db.getRepository(Candidate).metadata;
            const table = `${ctx.db.driver.escape(metadata.schema!)}.${ctx.db.driver.escape(metadata.tableName)}`;
            await ctx.db.query(
                `ALTER TABLE ${table} ADD CONSTRAINT test_no_cv_link CHECK (id <> ${candidateId} OR cv_id IS NULL)`,
            );
            try {
                await request(ctx.server)
                    .post('/cvs')
                    .send({
                        candidate_id: candidateId,
                        desiredPosition: 'Engineer',
                        skills: 'TypeScript',
                        experience: 'Experience',
                    })
                    .expect(500);
                expect(
                    await ctx.db
                        .getRepository(CV)
                        .countBy({ candidate_id: candidateId }),
                ).toBe(0);
                expect(
                    (
                        await ctx.db
                            .getRepository(Candidate)
                            .findOneByOrFail({ id: candidateId })
                    ).cv_id,
                ).toBeNull();
            } finally {
                await ctx.db.query(
                    `ALTER TABLE ${table} DROP CONSTRAINT test_no_cv_link`,
                );
            }
        });

        it('returns 400 for an invalid user id', async () => {
            await request(ctx.server)
                .post('/candidates')
                .send({ user_id: 'invalid' })
                .expect(400);
        });

        it('rejects a CV supplied when creating a candidate', async () => {
            const user = await ctx.user();
            await request(ctx.server)
                .post('/candidates')
                .send({ user_id: user.id, cv_id: 1 })
                .expect(400);
            expect(
                await ctx.db
                    .getRepository(Candidate)
                    .findOneBy({ user_id: user.id }),
            ).toBeNull();
        });
    });

    describe('list', () => {
        it('returns active candidates', async () => {
            const user = await ctx.user();
            const { candidateId, cvId } = await ctx.candidateAndCv(user);

            const response = await request(ctx.server)
                .get('/candidates')
                .expect(200);

            expect(response.body).toContainEqual({
                id: candidateId,
                user_id: user.id,
                cv_id: cvId,
                status: CandidateStatus.ACTIVE,
            });
        });
    });

    describe('get', () => {
        it('returns an active candidate by id', async () => {
            const user = await ctx.user();
            const { candidateId, cvId } = await ctx.candidateAndCv(user);

            const response = await request(ctx.server)
                .get(`/candidates/${candidateId}`)
                .expect(200);

            expect(response.body).toEqual({
                id: candidateId,
                user_id: user.id,
                cv_id: cvId,
                status: CandidateStatus.ACTIVE,
            });
        });

        it('returns 400 for a non-numeric candidate id', async () => {
            await request(ctx.server)
                .get('/candidates/not-a-number')
                .expect(400);
        });
    });

    describe('deactivate', () => {
        it('marks a candidate as rejected and hides it from active reads', async () => {
            const user = await ctx.user();
            const { candidateId } = await ctx.candidateAndCv(user);

            await request(ctx.server)
                .delete(`/candidates/${candidateId}`)
                .expect(204);

            const candidate = await ctx.db
                .getRepository(Candidate)
                .findOneByOrFail({ id: candidateId });
            expect(candidate.status).toBe(CandidateStatus.REJECTED);

            await request(ctx.server)
                .get(`/candidates/${candidateId}`)
                .expect(404);
        });
    });

    describe('reactivate', () => {
        it('marks a rejected candidate as active', async () => {
            const user = await ctx.user();
            const { candidateId } = await ctx.candidateAndCv(user);

            await request(ctx.server)
                .delete(`/candidates/${candidateId}`)
                .expect(204);
            await request(ctx.server)
                .patch(`/candidates/${candidateId}/activate`)
                .expect(204);

            const candidate = await ctx.db
                .getRepository(Candidate)
                .findOneByOrFail({ id: candidateId });
            expect(candidate.status).toBe(CandidateStatus.ACTIVE);
        });

        it('returns 404 for a candidate that does not exist', async () => {
            await request(ctx.server)
                .patch('/candidates/999999/activate')
                .expect(404);
        });
    });
});
