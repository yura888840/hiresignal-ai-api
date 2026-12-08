import { Injectable, Logger } from "@nestjs/common";
import { CandidateInterest } from "./candidate-interest.entity";
import { CandidateInterestsRepository } from "./candidate-interests.repository";
import { EntityNotFoundException } from "../exceptions/types/entity-not-found.exception";

@Injectable()
export class CandidateInterestService {
    private readonly logger: Logger = new Logger(CandidateInterestService.name);

    constructor(private readonly repository: CandidateInterestsRepository) {}

    async create(interest: CandidateInterest): Promise<CandidateInterest> {
        interest.isActive = true;
        const saved: CandidateInterest = await this.repository.save(interest);
        this.logger.log(`Candidate interest created: id ${saved.id}`);
        return saved;
    }

    async getAllActive(): Promise<CandidateInterest[]> {
        return this.repository.findAllActive();
    }

    async getAllByEmployer(employerId: number): Promise<CandidateInterest[]> {
        return this.repository.findAllByEmployerId(employerId);
    }

    async getAllByCandidate(candidateId: number): Promise<CandidateInterest[]> {
        return this.repository.findAllByCandidateId(candidateId);
    }

    async getById(id: number): Promise<CandidateInterest> {
        const interest = await this.repository.findById(id);
        if (!interest) {
            throw new EntityNotFoundException(CandidateInterest.name, id);
        }
        return interest;
    }

    async update(id: number, changes: Partial<CandidateInterest>): Promise<void> {
        const interest = await this.getById(id);
        Object.assign(interest, changes, { id });
        await this.repository.save(interest);
        this.logger.log(`Candidate interest updated: id ${id}`);
    }

    async deleteById(id: number): Promise<void> {
        await this.getById(id);
        await this.repository.deleteById(id);
        this.logger.log(`Candidate interest deleted: id ${id}`);
    }
}
