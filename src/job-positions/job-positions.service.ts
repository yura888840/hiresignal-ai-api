import { Injectable, Logger } from "@nestjs/common";
import { JobPosition } from "./job-position.entity";
import { JobPositionsRepository } from "./job-positions.repository";
import { EntityNotFoundException } from "../exceptions/types/entity-not-found.exception";

@Injectable()
export class JobPositionsService {
    private readonly logger: Logger = new Logger(JobPositionsService.name);

    constructor(private readonly repository: JobPositionsRepository) {}

    async create(position: JobPosition): Promise<JobPosition> {
        position.approved = false;
        const saved: JobPosition = await this.repository.save(position);
        this.logger.log(`Job position created: id ${saved.id}`);
        return saved;
    }

    async getAllApproved(): Promise<JobPosition[]> {
        return this.repository.findAllActive();
    }

    async getById(id: number): Promise<JobPosition> {
        const position = await this.repository.findById(id);
        if (!position) {
            throw new EntityNotFoundException(JobPosition.name, id);
        }
        return position;
    }

    async update(id: number, changes: Partial<JobPosition>): Promise<void> {
        const position = await this.getById(id);
        Object.assign(position, changes, { id });
        await this.repository.save(position);
        this.logger.log(`Job position updated: id ${id}`);
    }

    async approveById(id: number): Promise<void> {
        const position = await this.getById(id);
        position.approved = true;
        await this.repository.save(position);
        this.logger.log(`Job position marked as approved: id ${id}`);
    }

    async deleteById(id: number): Promise<void> {
        await this.getById(id);
        await this.repository.deleteById(id);
        this.logger.log(`Job position deleted: id ${id}`);
    }
}
