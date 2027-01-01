import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { Server } from 'node:http';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import supertest from 'supertest';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';
import { CVsModule } from '../../src/CVs/cvs.module';
import { CandidatesModule } from '../../src/candidates/candidates.module';
import { EmployersModule } from '../../src/employers/employers.module';
import { JobPositionsModule } from '../../src/job-positions/job-positions.module';
import { JobApplicationsModule } from '../../src/job-applications/job-applications.module';
import { CandidateInterestModuleModule } from '../../src/employer-to-candidate-interests/candidate-interest.module';
import { User } from '../../src/users/user.entity';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { Employer } from '../../src/employers/employer.entity';
import { EmploerVerificiationStatus } from '../../src/employers/enums/emploer-verification-status.enum';
import { JobPosition } from '../../src/job-positions/job-position.entity';

// Match the existing integration database while isolating each context's data and cleanup.
const connection = {
    type: 'postgres' as const,
    host: process.env.TEST_DB_HOST ?? 'localhost',
    port: Number(process.env.TEST_DB_PORT ?? 5432),
    username: process.env.TEST_DB_USER ?? 'postgres',
    password: process.env.TEST_DB_PASSWORD ?? 'qwerty123',
    database: process.env.TEST_DB_NAME ?? 'g_89_insurance_company_test',
};

export const FIXTURE_PASSWORD = 'TestPass123';

export type AuthenticatedRequest = (
    server: Server,
) => ReturnType<typeof supertest.agent>;

export class DatabaseTestContext {
    app: INestApplication;
    db: DataSource;

    // с какой целью этот DataSource нужен отдельно от db?
    // Он используется для управления схемой и выполнения административных операций, таких как создание и удаление схемы.
    private admin: DataSource;
    private readonly schema = `work_${randomBytes(8).toString('hex')}`;
    private userIndex = 0;
    private schemaCreated = false;
    private appClosed = false;

    get server(): Server {
        return this.app.getHttpServer() as Server;
    }

    get ds(): DataSource {
        return this.admin;
    }

    async start(): Promise<void> {
        this.admin = new DataSource(connection);
        try {
            await this.admin.initialize();
            await this.admin.query(`CREATE SCHEMA "${this.schema}"`);
            this.schemaCreated = true;

            const module: TestingModule = await Test.createTestingModule({
                imports: [
                    TypeOrmModule.forRoot({
                        ...connection,
                        schema: this.schema,
                        autoLoadEntities: true,
                        synchronize: true,
                        retryAttempts: 1,
                    }),
                    AuthModule,
                    UsersModule,
                    CVsModule,
                    CandidatesModule,
                    EmployersModule,
                    JobPositionsModule,
                    JobApplicationsModule,
                    CandidateInterestModuleModule,
                ],
            }).compile();

            this.app = module.createNestApplication();

            this.app.useGlobalPipes(
                new ValidationPipe({
                    transform: true,
                    whitelist: true,
                    forbidNonWhitelisted: true,
                }),
            );

            await this.app.init();

            this.db = module.get(DataSource);
        } catch (error) {
            try {
                await this.close();
            } catch (cleanupError) {
                throw new AggregateError(
                    [error, cleanupError],
                    'Database test context setup and cleanup failed',
                );
            }
            throw error;
        }
    }

    async close(): Promise<void> {
        const errors: unknown[] = [];
        try {
            if (this.app && !this.appClosed) {
                this.appClosed = true;
                await this.app.close();
            }
        } catch (error) {
            errors.push(error);
        }
        if (this.admin?.isInitialized) {
            try {
                if (this.schemaCreated) {
                    await this.admin.query(
                        `DROP SCHEMA IF EXISTS "${this.schema}" CASCADE`,
                    );
                    this.schemaCreated = false;
                }
            } catch (error) {
                errors.push(error);
            }
            try {
                await this.admin.destroy();
            } catch (error) {
                errors.push(error);
            }
        }
        if (errors.length === 1) throw errors[0];
        if (errors.length > 1) {
            throw new AggregateError(
                errors,
                'Database test context cleanup failed',
            );
        }
    }

    async user(role: UserRole = UserRole.CANDIDATE): Promise<User> {
        return this.db.getRepository(User).save({
            email: `fixture${++this.userIndex}@example.com`,
            password: await bcrypt.hash(FIXTURE_PASSWORD, 4),
            name: 'Test User',
            role,
            active: true,
        });
    }

    /** A replacement for Supertest's `request` that sends the user's credentials. */
    async requestAs(role: UserRole): Promise<AuthenticatedRequest> {
        const { email } = await this.user(role);
        return (server) =>
            supertest.agent(server).auth(email, FIXTURE_PASSWORD);
    }

    async employer(): Promise<Employer> {
        const user = await this.user();
        return this.db.getRepository(Employer).save({
            user,
            verificationStatus: EmploerVerificiationStatus.PENDING_VERIFICATION,
        });
    }

    async position(employer: Employer): Promise<JobPosition> {
        return this.db.getRepository(JobPosition).save({
            employer_id: employer.id,
            title: 'Engineer',
            desc: 'Description',
            location: 'Remote',
            salary: '100',
            requirements: 'TypeScript',
            approved: false,
        });
    }

    async candidateAndCv(
        user: User,
    ): Promise<{ candidateId: number; cvId: number }> {
        // The two non-null foreign keys form a cycle; insert both rows in one statement.
        const rows: { candidate_id: number; cv_id: number }[] =
            await this.db.query(
                `
      WITH ids AS (
        SELECT nextval(pg_get_serial_sequence('"${this.schema}".candidates', 'id'))::int AS candidate_id,
               nextval(pg_get_serial_sequence('"${this.schema}".cvs', 'id'))::int AS cv_id
      ), candidate AS (
        INSERT INTO "${this.schema}".candidates (id, user_id, cv_id, status)
        SELECT candidate_id, $1, cv_id, 'ACTIVE' FROM ids RETURNING id
      ), cv AS (
        INSERT INTO "${this.schema}".cvs (id, candidate_id, desired_position, skills, experience, approval_status)
        SELECT cv_id, candidate_id, 'Engineer', 'TypeScript', 'Experience', 'IN_REVIEW' FROM ids RETURNING id
      ) SELECT candidate.id AS candidate_id, cv.id AS cv_id FROM candidate CROSS JOIN cv`,
                [user.id],
            );
        return { candidateId: rows[0].candidate_id, cvId: rows[0].cv_id };
    }
}
