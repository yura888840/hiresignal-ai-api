import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import request from 'supertest';
import { AuthService } from '../../src/auth/auth.service';
import { AuthGuard } from '../../src/auth/guards/auth.guard';
import { RolesGuard } from '../../src/auth/guards/roles.guard';
import { ChatController } from '../../src/chat/chat.controller';
import { ChatService } from '../../src/chat/chat.service';
import { AiService } from '../../src/ai/ai.service';
import { EmbeddingsService } from '../../src/ai/embeddings.service';
import { VectorStorageService } from '../../src/vector-storage/vector-storage.service';

describe('ChatController (IT)', () => {
    const RESOURCE_NAME = '/chat';
    let app: INestApplication;
    let httpServer: Server;
    jest.setTimeout(30_000);
    const embeddings = { getEmbedding: jest.fn() };
    const storage = { searchSimilar: jest.fn() };
    const ai = { generateResponse: jest.fn() };

    beforeAll(async () => {
        const module = await Test.createTestingModule({
            controllers: [ChatController],
            providers: [
                ChatService,
                { provide: EmbeddingsService, useValue: embeddings },
                { provide: VectorStorageService, useValue: storage },
                { provide: AiService, useValue: ai },
                // Guards are active to verify that chat stays public
                { provide: AuthService, useValue: {} },
                { provide: APP_GUARD, useClass: AuthGuard },
                { provide: APP_GUARD, useClass: RolesGuard },
            ],
        }).compile();
        app = module.createNestApplication();
        app.useGlobalPipes(
            new ValidationPipe({
                transform: true,
                whitelist: true,
                forbidNonWhitelisted: true,
            }),
        );
        await app.init();
        httpServer = app.getHttpServer() as Server;
    });

    beforeEach(() => jest.resetAllMocks());

    afterAll(async () => {
        await app?.close();
    });

    describe('chat request', () => {
        it('should return the generated answer using retrieved context', async () => {
            embeddings.getEmbedding.mockResolvedValue([0.1, 0.2]);
            storage.searchSimilar.mockResolvedValue(['Relevant context']);
            ai.generateResponse.mockResolvedValue('Answer');

            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .send({ message: 'What is this?' })
                .expect(HttpStatus.OK);

            expect(response.text).toBe('Answer');
            expect(embeddings.getEmbedding).toHaveBeenCalledTimes(1);
            expect(embeddings.getEmbedding).toHaveBeenCalledWith(
                'What is this?',
            );
            expect(storage.searchSimilar).toHaveBeenCalledTimes(1);
            expect(storage.searchSimilar).toHaveBeenCalledWith([0.1, 0.2]);
            expect(ai.generateResponse).toHaveBeenCalledTimes(1);
            expect(ai.generateResponse).toHaveBeenCalledWith(
                expect.stringContaining('Relevant context'),
            );
            expect(ai.generateResponse).toHaveBeenCalledWith(
                expect.stringContaining('What is this?'),
            );
        });

        it.each([
            ['missing message', {}, 'message should not be empty'],
            ['empty message', { message: '' }, 'message should not be empty'],
            [
                'non-string message',
                { message: 123 },
                'message must be a string',
            ],
            [
                'unknown property',
                { message: 'hello', extra: true },
                'property extra should not exist',
            ],
        ])(
            'should reject a request with %s',
            async (_description, body, message) => {
                const response = await request(httpServer)
                    .post(RESOURCE_NAME)
                    .send(body)
                    .expect(HttpStatus.BAD_REQUEST);

                expect(response.body).toEqual(
                    expect.objectContaining({
                        statusCode: HttpStatus.BAD_REQUEST,
                        message: expect.arrayContaining([message]),
                    }),
                );
                expect(embeddings.getEmbedding).not.toHaveBeenCalled();
                expect(storage.searchSimilar).not.toHaveBeenCalled();
                expect(ai.generateResponse).not.toHaveBeenCalled();
            },
        );

        it('should return an error when the embedding provider fails', async () => {
            embeddings.getEmbedding.mockRejectedValue(
                new Error('provider failed'),
            );

            const response = await request(httpServer)
                .post(RESOURCE_NAME)
                .send({ message: 'Hello' })
                .expect(HttpStatus.INTERNAL_SERVER_ERROR);

            expect(response.body).toEqual({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: 'Internal server error',
            });
            expect(embeddings.getEmbedding).toHaveBeenCalledWith('Hello');
            expect(storage.searchSimilar).not.toHaveBeenCalled();
            expect(ai.generateResponse).not.toHaveBeenCalled();
        });
    });
});
