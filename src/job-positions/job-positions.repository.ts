import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { JobPosition } from "./job-position.entity";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class JobPositionsRepository {
    constructor(
        @InjectRepository(JobPosition)
        private readonly repository: Repository<JobPosition>
    ) {}

    async save(jobPosition: JobPosition): Promise<JobPosition> {
        return this.repository.save(jobPosition);
    }

    async findAll(): Promise<JobPosition[]> {
        return this.repository.find();
    }

    async findAllActive(): Promise<JobPosition[]> {
        return this.repository.findBy({ approved: true });
    }

    async findById(id: number): Promise<JobPosition | null> {
        return this.repository.findOne({ where: { id }, relations: { employer: true } });
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.delete(id);
    }
}