
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { JobApplication } from "./job-application.entity";
import { JobApplicationStatus } from "./enums/job-application-status.enum";

@Injectable()
export class JobApplicationRepository {
    constructor(
        @InjectRepository(JobApplication)
        private readonly repository: Repository<JobApplication>
    ) {}

    async save(jobApplication: JobApplication): Promise<JobApplication> {
        return this.repository.save(jobApplication);
    }

    async findAll(): Promise<JobApplication[]> {
        return this.repository.find();
    }

    async findAllActive(): Promise<JobApplication[]> {
        return this.repository.findBy({ status: JobApplicationStatus.APPLIED });
    }

    async findById(id: number): Promise<JobApplication | null> {
        return this.repository.findOne({ where: { id } });
    }

    async findAllByEmployerId(employerId: number): Promise<JobApplication[]> {
        return this.repository.createQueryBuilder("application")
            .leftJoin("application.position", "position")
            .leftJoin("position.employer", "employer")
            .where("employer.id = :employerId", { employerId })
            .andWhere("application.status = :status", { status: JobApplicationStatus.APPLIED })
            .getMany();
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.delete(id);
    }
}