import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { JobApplication } from "./job-application.entity";
import { JobApplicationRepository } from "./job-application.repository";
import { JobApplicationController } from "./job-application.controller";
import { JobApplicationsService } from "./job-applications.service";
import { JobApplicationMapper } from "./dto/job-application.mapper";

@Module({
    imports: [TypeOrmModule.forFeature([JobApplication])],
    providers: [JobApplicationRepository, JobApplicationsService, JobApplicationMapper],
    controllers: [JobApplicationController],
})

export class JobApplicationsModule{}