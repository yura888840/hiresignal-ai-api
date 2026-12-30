import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/guards/auth.guard';
import { VectorStorageModule } from './vector-storage/vector-storage.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from './users/users.module';
import { CVsModule } from './CVs/cvs.module';
import { CandidatesModule } from './candidates/candidates.module';
import { JobPositionsModule } from './job-positions/job-positions.module';
import { EmployersModule } from './employers/employers.module';
import { CandidateInterestModuleModule } from './employer-to-candidate-interests/candidate-interest.module';
import { JobApplicationsModule } from './job-applications/job-applications.module';
import { AiModule } from './ai/ai.module';
import { ChatModule } from './chat/chat.module';
import { RolesGuard } from './auth/guards/roles.guard';
import { AuthModule } from './auth/auth.module';

@Module({
    imports: [
        AuthModule,
        AiModule,
        ChatModule,
        VectorStorageModule,
        IngestionModule,
        UsersModule,
        CVsModule,
        CandidatesModule,
        JobPositionsModule,
        EmployersModule,
        CandidateInterestModuleModule,
        JobApplicationsModule,
        TypeOrmModule.forRoot({
            type: 'postgres',
            host: 'localhost',
            port: 5432,
            username: 'postgres',
            password: 'qwerty123',
            database: 'work',
            autoLoadEntities: true,
            synchronize: true,
        }),
        ConfigModule.forRoot({
            isGlobal: true,
        }),
    ],
    providers: [
        {
            provide: APP_GUARD,
            useClass: AuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: RolesGuard,
        },
    ],
})
export class AppModule {}
