import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Candidate } from "./candidate.entity";
import { Repository } from "typeorm";
import { CandidateStatus } from "./enums/candidate-status.enum";


@Injectable()
export class CandidatesRepository {
    constructor(
        @InjectRepository(Candidate)
        private readonly repository: Repository<Candidate>
    ) {}

    async save(user: Candidate): Promise<Candidate> {
        return this.repository.save(user);
    }

    async findAllActive(): Promise<Candidate[]> {
        return this.repository.findBy({ status: CandidateStatus.ACTIVE });
    }

    async findById(id: number): Promise<Candidate | null> {
    return this.repository.findOne({ 
        where: { id },
        relations: {'user': true}
    });
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.delete(id);
    }
}