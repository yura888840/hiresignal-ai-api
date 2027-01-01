import { HttpStatus, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import supertest from 'supertest';
import { AuthService } from '../../src/auth/auth.service';
import { AuthGuard } from '../../src/auth/guards/auth.guard';
import { RolesGuard } from '../../src/auth/guards/roles.guard';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { IngestionController } from '../../src/ingestion/ingestion.controller';
import { IngestionService } from '../../src/ingestion/ingestion.service';
import { UnsupportedFileFormatException } from '../../src/exceptions/types/unsupported-file-format.exception';

describe('IngestionController (IT)', () => {
    const RESOURCE_NAME = '/ingestion/upload';
    let app: INestApplication;
    let httpServer: Server;
    const ingestion = { ingest: jest.fn() };
    const auth = { getAuthenticatedUser: jest.fn() };
    const request = (server: Server) =>
        supertest.agent(server).auth(UserRole.ADMIN, 'password');

    beforeAll(async () => {
        const module = await Test.createTestingModule({
            controllers: [IngestionController],
            providers: [
                { provide: IngestionService, useValue: ingestion },
                { provide: AuthService, useValue: auth },
                { provide: APP_GUARD, useClass: AuthGuard },
                { provide: APP_GUARD, useClass: RolesGuard },
            ],
        }).compile();
        app = module.createNestApplication();
        await app.init();
        httpServer = app.getHttpServer() as Server;
    });

    beforeEach(() => {
        jest.resetAllMocks();
        // The stub treats the username as the role of the authenticated user
        auth.getAuthenticatedUser.mockImplementation(async (role: UserRole) => ({
            role,
        }));
    }, 30_000);

    afterAll(async () => {
        await app?.close();
    }, 30_000);

    describe('authorization', () => {
        it.each([
            [
                'anonymous callers',
                undefined,
                HttpStatus.UNAUTHORIZED,
                'Unauthorized',
            ],
            [
                'candidates',
                UserRole.CANDIDATE,
                HttpStatus.FORBIDDEN,
                'Forbidden resource',
            ],
            [
                'employers',
                UserRole.EMPLOYER,
                HttpStatus.FORBIDDEN,
                'Forbidden resource',
            ],
        ])('should reject %s', async (_description, role, status, message) => {
            const upload = supertest(httpServer).post(RESOURCE_NAME);
            if (role) upload.auth(role, 'password');

            await upload
                .expect(status)
                .expect(({ body }) => expect(body.message).toBe(message));

            expect(ingestion.ingest).not.toHaveBeenCalled();
        });
    });

    describe('upload', () => {
        it('should pass the multipart file to ingestion and return its chunk count', async () => {
            ingestion.ingest.mockResolvedValue(3);

            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .attach('file', Buffer.from('Hello document'), {
                    filename: 'resume.txt',
                    contentType: 'text/plain',
                })
                .expect(HttpStatus.CREATED);

            expect(response.body).toEqual({ chunksCreated: 3 });
            expect(ingestion.ingest).toHaveBeenCalledTimes(1);
            expect(ingestion.ingest).toHaveBeenCalledWith(
                expect.objectContaining({
                    fieldname: 'file',
                    originalname: 'resume.txt',
                    mimetype: 'text/plain',
                    buffer: Buffer.from('Hello document'),
                }),
            );
        });

        it('should propagate an unsupported-format error from ingestion', async () => {
            ingestion.ingest.mockRejectedValue(
                new UnsupportedFileFormatException('image/png'),
            );

            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .attach('file', Buffer.from('image'), {
                    filename: 'image.png',
                    contentType: 'image/png',
                })
                .expect(HttpStatus.BAD_REQUEST);

            expect(response.body).toEqual({
                statusCode: HttpStatus.BAD_REQUEST,
                message: 'image/png is not supported',
            });
            expect(ingestion.ingest).toHaveBeenCalledTimes(1);
        });

        it('should reject a missing file before invoking ingestion', async () => {
            ingestion.ingest.mockResolvedValue(3);

            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .expect(HttpStatus.BAD_REQUEST);

            expect(response.body).toEqual(
                expect.objectContaining({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: 'File is required',
                }),
            );
            expect(ingestion.ingest).not.toHaveBeenCalled();
        });

        it('should reject a multipart file under the wrong field name', async () => {
            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .attach('other', Buffer.from('x'), 'x.txt')
                .expect(HttpStatus.BAD_REQUEST);

            expect(response.body).toEqual(
                expect.objectContaining({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: 'Unexpected file field - other',
                }),
            );
            expect(ingestion.ingest).not.toHaveBeenCalled();
        });
    });
});
