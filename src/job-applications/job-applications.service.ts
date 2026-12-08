import { Injectable, Logger } from "@nestjs/common";
import { JobApplication } from "./job-application.entity";
import { JobApplicationRepository } from "./job-application.repository";
import { JobApplicationStatus } from "./enums/job-application-status.enum";
import { EntityNotFoundException } from "../exceptions/types/entity-not-found.exception";

@Injectable()
export class JobApplicationsService {
    private readonly logger: Logger = new Logger(JobApplicationsService.name);

    constructor(private readonly repository: JobApplicationRepository) {}

    async create(application: JobApplication): Promise<JobApplication> {
        application.status = JobApplicationStatus.DRAFT;
        const saved: JobApplication = await this.repository.save(application);
        this.logger.log(`Job application created: id ${saved.id}`);
        return saved;
    }

    async getAllApplied(): Promise<JobApplication[]> {
        return this.repository.findAllActive();
    }

    async getById(id: number): Promise<JobApplication> {
        const application = await this.repository.findById(id);
        if (!application) {
            throw new EntityNotFoundException(JobApplication.name, id);
        }
        return application;
    }

    async getByEmployerId(employerId: number): Promise<JobApplication[]> {
        return this.repository.findAllByEmployerId(employerId);
    }

    async update(id: number, changes: Partial<JobApplication>): Promise<void> {
        const application = await this.getById(id);
        Object.assign(application, changes, { id });
        await this.repository.save(application);
        this.logger.log(`Job application updated: id ${id}`);
    }

    async approveById(id: number): Promise<void> {
        const application = await this.getById(id);
        application.status = JobApplicationStatus.APPLIED;
        
        await this.repository.save(application);
        this.logger.log(`Job application marked as applied: id ${id}`);
    }

    async deleteById(id: number): Promise<void> {
        await this.getById(id);
        await this.repository.deleteById(id);
        this.logger.log(`Job application deleted: id ${id}`);
    }
}
