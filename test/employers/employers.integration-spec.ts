import { HttpStatus } from '@nestjs/common';
import { Server } from 'node:http';
import request from 'supertest';
import { Repository } from 'typeorm';
import { Employer } from '../../src/employers/employer.entity';
import { EmploerVerificiationStatus as Status } from '../../src/employers/enums/emploer-verification-status.enum';
import { DatabaseTestContext } from '../helpers/database';

describe('EmployersController (IT)', () => {
    const RESOURCE_NAME = '/employers';
    const UNKNOWN_ID = 2147483647;
    const context = new DatabaseTestContext();
    let httpServer: Server;
    let repository: Repository<Employer>;

    beforeAll(async () => {
        await context.start();

        httpServer = context.server;
        repository = context.db.getRepository(Employer);
    }, 30_000);

    afterEach(async () => {
        if (repository) {
            await repository.deleteAll();
        }
    }, 30_000);

    afterAll(async () => {
        await context.close();
    }, 30_000);

    describe('create', () => {
        it('should create an employer with pending verification', async () => {
            const user = await context.user();
            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .send({
                    user_id: user.id,
                    verification_status: Status.CONFIRMED,
                })
                .expect(HttpStatus.CREATED);

            expect(response.body).toEqual({
                id: expect.any(Number),
                user_id: user.id,
                verificationStatus: Status.PENDING_VERIFICATION,
            });
            const saved = await repository.findOneOrFail({
                where: { id: response.body.id },
                relations: { user: true },
            });
            expect(saved.verificationStatus).toBe(Status.PENDING_VERIFICATION);
            expect(saved.user.id).toBe(user.id);
        });

        it('should reject an invalid body', async () => {
            await request(httpServer)
                .post(RESOURCE_NAME)
                .send({ user_id: 0, verification_status: 'wrong' })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toEqual(
                        expect.arrayContaining([
                            'user_id must be a positive number',
                            expect.stringContaining(
                                'verification_status must be one of the following values',
                            ),
                        ]),
                    ),
                );
            expect(await repository.count()).toBe(0);
        });
    });

    describe('read', () => {
        it('should return an employer by id', async () => {
            const user = await context.user();
            const employer = await repository.save({
                user,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            const response = await request(httpServer)
                .get(`${RESOURCE_NAME}/${employer.id}`)
                .expect(HttpStatus.OK);
            expect(response.body).toEqual({
                id: employer.id,
                user_id: user.id,
                verificationStatus: Status.PENDING_VERIFICATION,
            });
        });

        it('should return an empty list when no employers are confirmed', async () => {
            const user = await context.user();
            await repository.save({
                user,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            const response = await request(httpServer)
                .get(RESOURCE_NAME)
                .expect(HttpStatus.OK);
            expect(response.body).toEqual([]);
        });

        it('should return only confirmed employers', async () => {
            const confirmedUser = await context.user();
            const pendingUser = await context.user();
            const confirmed = await repository.save({
                user: confirmedUser,
                verificationStatus: Status.CONFIRMED,
            });
            await repository.save({
                user: pendingUser,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            const response = await request(httpServer)
                .get(RESOURCE_NAME)
                .expect(HttpStatus.OK);
            expect(response.body).toEqual([
                {
                    id: confirmed.id,
                    user_id: confirmedUser.id,
                    verificationStatus: Status.CONFIRMED,
                },
            ]);
        });

        it('should reject a non-numeric id', async () => {
            await request(httpServer)
                .get(`${RESOURCE_NAME}/nope`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (numeric string is expected)',
                    ),
                );
        });

        it('should return 404 for an unknown id', async () => {
            await request(httpServer)
                .get(`${RESOURCE_NAME}/${UNKNOWN_ID}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Employer with id ${UNKNOWN_ID} not found`,
                    ),
                );
        });
    });

    describe('update', () => {
        it('should update the verification status and preserve the user', async () => {
            const user = await context.user();
            const employer = await repository.save({
                user,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${employer.id}`)
                .send({ verificationStatus: Status.REJECTED })
                .expect(HttpStatus.NO_CONTENT);

            const saved = await repository.findOneOrFail({
                where: { id: employer.id },
                relations: { user: true },
            });
            expect(saved.verificationStatus).toBe(Status.REJECTED);
            expect(saved.user.id).toBe(user.id);
        });

        it('should reject an invalid verification status', async () => {
            const user = await context.user();
            const employer = await repository.save({
                user,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${employer.id}`)
                .send({ verificationStatus: 'wrong' })
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toEqual(
                        expect.arrayContaining([
                            expect.stringContaining(
                                'verificationStatus must be one of the following values',
                            ),
                        ]),
                    ),
                );
            const saved = await repository.findOneByOrFail({ id: employer.id });
            expect(saved.verificationStatus).toBe(Status.PENDING_VERIFICATION);
        });

        it('should return 404 for an unknown id', async () => {
            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${UNKNOWN_ID}`)
                .send({ verificationStatus: Status.REJECTED })
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Employer with id ${UNKNOWN_ID} not found`,
                    ),
                );
        });
    });

    describe('delete', () => {
        it('should delete an employer', async () => {
            const user = await context.user();
            const employer = await repository.save({
                user,
                verificationStatus: Status.PENDING_VERIFICATION,
            });

            await request(httpServer)
                .delete(`${RESOURCE_NAME}/${employer.id}`)
                .expect(HttpStatus.NO_CONTENT);
            expect(await repository.findOneBy({ id: employer.id })).toBeNull();
            await request(httpServer)
                .get(`${RESOURCE_NAME}/${employer.id}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Employer with id ${employer.id} not found`,
                    ),
                );
        });

        it('should return 404 for an unknown id', async () => {
            await request(httpServer)
                .delete(`${RESOURCE_NAME}/${UNKNOWN_ID}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Employer with id ${UNKNOWN_ID} not found`,
                    ),
                );
        });
    });

    describe('confirm', () => {
        it('should confirm an employer and preserve the user', async () => {
            const user = await context.user();
            const employer = await repository.save({
                user,
                verificationStatus: Status.REJECTED,
            });

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${employer.id}/confirm`)
                .expect(HttpStatus.NO_CONTENT);

            const saved = await repository.findOneOrFail({
                where: { id: employer.id },
                relations: { user: true },
            });
            expect(saved.verificationStatus).toBe(Status.CONFIRMED);
            expect(saved.user.id).toBe(user.id);
        });

        it('should return 404 for an unknown id', async () => {
            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${UNKNOWN_ID}/confirm`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `Employer with id ${UNKNOWN_ID} not found`,
                    ),
                );
        });
    });
});
