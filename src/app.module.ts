import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { CVsModule } from './CVs/cvs.module';
import { CandidatesModule } from './candidates/candidates.module';
import { JobPositionsModule } from './job-positions/job-positions.module';
import { EmployersModule } from './employers/employers.module';
import { CandidateInterestModuleModule } from './employer-to-candidate-interests/candidate-interest.module';
import { JobApplicationsModule } from './job-applications/job-applications.module';

@Module({
  imports: [ 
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
  ],
})
export class AppModule {}
