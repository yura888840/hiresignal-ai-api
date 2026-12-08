import { Injectable, Logger } from "@nestjs/common";
import { Employer } from "./employer.entity";
import { EmployersRepository } from "./employers.repository";
import { EmploerVerificiationStatus } from "./enums/emploer-verification-status.enum";
import { EntityNotFoundException } from "../exceptions/types/entity-not-found.exception";

@Injectable()
export class EmployersService {
    private readonly logger: Logger = new Logger(EmployersService.name);

    constructor(private readonly repository: EmployersRepository) {}

    async create(employer: Employer): Promise<Employer> {
        employer.verificationStatus = EmploerVerificiationStatus.PENDING_VERIFICATION;
        const saved: Employer = await this.repository.save(employer);
        this.logger.log(`Employer created: id ${saved.id}`);
        return saved;
    }

    async getAllConfirmed(): Promise<Employer[]> {
        return this.repository.findAllActive();
    }

    async getById(id: number): Promise<Employer> {
        const employer = await this.repository.findById(id);
        if (!employer) {
            throw new EntityNotFoundException(Employer.name, id);
        }
        return employer;
    }

    async update(id: number, changes: Partial<Employer>): Promise<void> {
        const employer = await this.getById(id);
        Object.assign(employer, changes, { id });
        await this.repository.save(employer);
        this.logger.log(`Employer updated: id ${id}`);
    }

    async confirmById(id: number): Promise<void> {
        const employer = await this.getById(id);
        employer.verificationStatus = EmploerVerificiationStatus.CONFIRMED;
        await this.repository.save(employer);
        this.logger.log(`Employer marked as confirmed: id ${id}`);
    }

    async deleteById(id: number): Promise<void> {
        await this.getById(id);
        await this.repository.deleteById(id);
        this.logger.log(`Employer deleted: id ${id}`);
    }
}
