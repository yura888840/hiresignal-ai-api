import { Injectable, Logger } from '@nestjs/common';
import { CandidatesRepository } from './candidates.repository';
import { Candidate } from './candidate.entity';
import { CandidateStatus } from './enums/candidate-status.enum';
import { EntityNotFoundException } from '../exceptions/types/entity-not-found.exception';

@Injectable()
export class CandidatesService {
    private readonly logger: Logger = new Logger(CandidatesService.name);

    constructor(
        private readonly repository: CandidatesRepository
    ) {}

    async create(candidate: Candidate): Promise<Candidate> {
        candidate.status = CandidateStatus.WAITING_FOR_VERIFICATION;
        const saved: Candidate = await this.repository.save(candidate);
        this.logger.log(`Candidate created: id ${saved.id}`);
        return saved;
    }

    async getAllActiveCandidates(): Promise<Candidate[]> {
        return this.repository.findAllActive();
    }

    async getActiveUserById(id: number): Promise<Candidate> {
        const candidate: Candidate | null = await this.repository.findById(id);

        if (!candidate || candidate.status !== CandidateStatus.ACTIVE) {
            throw new EntityNotFoundException(Candidate.name, id);
        }

        return candidate;
    }

    async activateById(id: number): Promise<void> {
        const foundCandate: Candidate | null = await this.repository.findById(id);

        if (!foundCandate) {
            throw new EntityNotFoundException(Candidate.name, id);
        }

        foundCandate.status = CandidateStatus.ACTIVE;
        await this.repository.save(foundCandate);
        this.logger.log(`Candidate marked as active: id ${id}`);
    }

    async deleteById(id: number): Promise<void> {
        const candidate: Candidate = await this.getActiveUserById(id);
        candidate.status = CandidateStatus.REJECTED;

        await this.repository.save(candidate);
        this.logger.log(`Candidate marked as rejected: id ${id}`);
    }
}