import { Repository } from 'typeorm';
import { User } from '../../src/users/user.entity';
import { UserSaveDto } from '../../src/users/dto/user-save.dto';
import supertest from 'supertest';
import * as bcrypt from 'bcrypt';
import { itEnforcesRoles } from '../helpers/authorization';
import { HttpStatus } from '@nestjs/common';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import {
    AuthenticatedRequest,
    DatabaseTestContext,
    FIXTURE_PASSWORD,
} from '../helpers/database';

describe('UsersController (IT)', () => {
    const RESOURCE_NAME = '/users';
    let SAVE_DTO: UserSaveDto;

    const SAVE_DTO_WITH_INCORRECT_EMAIL: UserSaveDto = {
        email: 'usertest.com',
        password: 'TestUserPass1',
        name: 'User Name',
    };

    let context: DatabaseTestContext;
    let httpServer: Server;
    let repository: Repository<User>;
    let request: AuthenticatedRequest;

    beforeEach(async () => {
        SAVE_DTO = {
            email: `user-${randomUUID()}@test.com`,
            password: 'TestUserPass1',
            name: 'User Name',
        };
        context = new DatabaseTestContext();
        await context.start();
        httpServer = context.server;
        repository = context.db.getRepository(User);
        request = await context.requestAs(UserRole.ADMIN);
    }, 30_000);

    afterEach(async () => {
        await context.close();
    }, 30_000);

    describe('authentication', () => {
        const basic = (credentials: string) =>
            `Basic ${Buffer.from(credentials).toString('base64')}`;

        it('should accept a password containing colons', async () => {
            const admin = await context.user(UserRole.ADMIN);
            await repository.update(admin.id, {
                password: await bcrypt.hash('Pass:word:1', 4),
            });

            await supertest(httpServer)
                .get(RESOURCE_NAME)
                .auth(admin.email, 'Pass:word:1')
                .expect(HttpStatus.OK);
        });

        it.each([
            ['a Bearer token', () => 'Bearer token', 'Invalid auth header'],
            [
                'credentials without a colon',
                (email: string) => basic(email),
                'Invalid auth header',
            ],
            [
                'a wrong password',
                (email: string) => basic(`${email}:WrongPass1`),
                'Invalid credentials',
            ],
            [
                'an unknown email',
                () => basic(`nobody@example.com:${FIXTURE_PASSWORD}`),
                'Invalid credentials',
            ],
        ])('should reject %s', async (_description, header, message) => {
            const admin = await context.user(UserRole.ADMIN);

            await supertest(httpServer)
                .get(RESOURCE_NAME)
                .set('Authorization', header(admin.email))
                .expect(HttpStatus.UNAUTHORIZED)
                .expect(({ body }) => expect(body.message).toBe(message));
        });

        it('should reject a deactivated user', async () => {
            const admin = await context.user(UserRole.ADMIN);
            await repository.update(admin.id, { active: false });

            await supertest(httpServer)
                .get(RESOURCE_NAME)
                .auth(admin.email, FIXTURE_PASSWORD)
                .expect(HttpStatus.UNAUTHORIZED)
                .expect(({ body }) =>
                    expect(body.message).toBe('Invalid credentials'),
                );
        });
    });

    describe('authorization', () => {
        const admins = [UserRole.ADMIN];
        const everyone = Object.values(UserRole);

        itEnforcesRoles(
            () => context,
            [
                ['post', RESOURCE_NAME, admins],
                ['get', RESOURCE_NAME, admins],
                ['get', `${RESOURCE_NAME}/999999`, admins],
                ['patch', `${RESOURCE_NAME}/999999`, everyone],
                ['delete', `${RESOURCE_NAME}/999999`, everyone],
                ['patch', `${RESOURCE_NAME}/999999/restore`, everyone],
                [
                    'patch',
                    `${RESOURCE_NAME}/999999/set-role/${UserRole.ADMIN}`,
                    admins,
                ],
            ],
        );

        it('should keep the role when a candidate tries to change it', async () => {
            const user = await context.user();
            const asCandidate = await context.requestAs(UserRole.CANDIDATE);

            await asCandidate(httpServer)
                .patch(
                    `${RESOURCE_NAME}/${user.id}/set-role/${UserRole.ADMIN}`,
                )
                .expect(HttpStatus.FORBIDDEN);

            expect(
                (await repository.findOneByOrFail({ id: user.id })).role,
            ).toBe(UserRole.CANDIDATE);
        });
    });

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
            expect(
                await repository.countBy({
                    email: SAVE_DTO_WITH_INCORRECT_EMAIL.email,
                }),
            ).toBe(0);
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
