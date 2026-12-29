import { Repository } from 'typeorm';
import { User } from '../../src/users/user.entity';
import { UserSaveDto } from '../../src/users/dto/user-save.dto';
import request from 'supertest';
import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import { DatabaseTestContext } from '../helpers/database';

describe('UsersController (IT)', () => {
    const RESOURCE_NAME = '/users';
    const SAVE_DTO: UserSaveDto = {
        email: `user-${randomUUID()}@test.com`,
        password: 'TestUserPass1',
        name: 'User Name',
    };

    const SAVE_DTO_WITH_INCORRECT_EMAIL: UserSaveDto = {
        email: 'usertest.com',
        password: 'TestUserPass1',
        name: 'User Name',
    };

    const context = new DatabaseTestContext();
    let httpServer: Server;
    let repository: Repository<User>;

    beforeAll(async () => {
        await context.start();
        httpServer = context.server;
        repository = context.db.getRepository(User);
    }, 30_000);

    afterEach(async () => {
        if (repository) {
            await repository.delete({ email: SAVE_DTO.email });

            await repository.deleteAll();
        }
    }, 30_000);

    afterAll(async () => {
        await context.close();
    }, 30_000);

    describe('create', () => {
        it('should create user', async () => {
            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            expect(response.body).toBeDefined();
            expect(response.body.password).toBeUndefined();
            expect(response.body).toEqual(
                expect.objectContaining({
                    id: expect.any(Number),
                    name: SAVE_DTO.name,
                    role: UserRole.CANDIDATE,
                }),
            );

            const savedUser = await repository.findOneBy({
                id: response.body.id,
            });
            expect(savedUser).toBeDefined();
            expect(savedUser).toEqual(
                expect.objectContaining({
                    email: SAVE_DTO.email,
                    name: SAVE_DTO.name,
                    role: UserRole.CANDIDATE,
                    active: true,
                }),
            );
        });

        it('should return 400 if email is incorrect', async () => {
            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO_WITH_INCORRECT_EMAIL)
                .expect(HttpStatus.BAD_REQUEST);

            expect(response.body.message).toEqual(
                expect.arrayContaining(['email must be an email']),
            );
            expect(await repository.count()).toBe(0);
        });
    });

    describe('read', () => {
        it('should return active users', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            const response = await request(httpServer)
                .get(RESOURCE_NAME)
                .expect(HttpStatus.OK);

            expect(response.body).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        id: created.body.id,
                        name: SAVE_DTO.name,
                        role: UserRole.CANDIDATE,
                    }),
                ]),
            );
            expect(response.body[0].email).toBeUndefined();
            expect(response.body[0].password).toBeUndefined();
        });

        it('should return an active user by id', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            const response = await request(httpServer)
                .get(`${RESOURCE_NAME}/${created.body.id}`)
                .expect(HttpStatus.OK);

            expect(response.body).toEqual({
                id: created.body.id,
                name: SAVE_DTO.name,
                role: UserRole.CANDIDATE,
            });
        });

        it('should return 404 for an unknown user id', async () => {
            await request(httpServer)
                .get(`${RESOURCE_NAME}/2147483647`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'User with id 2147483647 not found',
                    ),
                );
        });
    });

    describe('update', () => {
        it('should update the user name', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${created.body.id}`)
                .send({ newName: 'Updated User' })
                .expect(HttpStatus.NO_CONTENT);

            const updatedUser = await repository.findOneBy({
                id: created.body.id,
            });
            expect(updatedUser?.name).toBe('Updated User');
        });
    });

    describe('delete and restore', () => {
        it('should deactivate a user', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            await request(httpServer)
                .delete(`${RESOURCE_NAME}/${created.body.id}`)
                .expect(HttpStatus.NO_CONTENT);

            const deletedUser = await repository.findOneBy({
                id: created.body.id,
            });
            expect(deletedUser?.active).toBe(false);

            await request(httpServer)
                .get(`${RESOURCE_NAME}/${created.body.id}`)
                .expect(HttpStatus.NOT_FOUND)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        `User with id ${created.body.id} not found`,
                    ),
                );
        });

        it('should restore an inactive user', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            await request(httpServer)
                .delete(`${RESOURCE_NAME}/${created.body.id}`)
                .expect(HttpStatus.NO_CONTENT);

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${created.body.id}/restore`)
                .expect(HttpStatus.NO_CONTENT);

            const restoredUser = await repository.findOneBy({
                id: created.body.id,
            });
            expect(restoredUser?.active).toBe(true);

            await request(httpServer)
                .get(`${RESOURCE_NAME}/${created.body.id}`)
                .expect(HttpStatus.OK);
        });
    });

    describe('set role', () => {
        it('should change the user role', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            await request(httpServer)
                .patch(
                    `${RESOURCE_NAME}/${created.body.id}/set-role/${UserRole.EMPLOYER}`,
                )
                .expect(HttpStatus.NO_CONTENT);

            const updatedUser = await repository.findOneBy({
                id: created.body.id,
            });
            expect(updatedUser?.role).toBe(UserRole.EMPLOYER);
        });

        it('should reject an unknown role', async () => {
            const created = await request(httpServer)
                .post(RESOURCE_NAME)
                .send(SAVE_DTO)
                .expect(HttpStatus.CREATED);

            await request(httpServer)
                .patch(`${RESOURCE_NAME}/${created.body.id}/set-role/UNKNOWN`)
                .expect(HttpStatus.BAD_REQUEST)
                .expect(({ body }) =>
                    expect(body.message).toBe(
                        'Validation failed (enum string is expected)',
                    ),
                );
            expect(
                (await repository.findOneByOrFail({ id: created.body.id }))
                    .role,
            ).toBe(UserRole.CANDIDATE);
        });
    });
});
