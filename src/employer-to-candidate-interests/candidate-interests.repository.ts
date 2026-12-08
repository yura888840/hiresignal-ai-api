import { CandidateInterest } from "./candidate-interest.entity";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class CandidateInterestsRepository {
    constructor(
        @InjectRepository(CandidateInterest)
        private readonly repository: Repository<CandidateInterest>
    ) {}

    async save(candidateInterest: CandidateInterest): Promise<CandidateInterest> {
        return this.repository.save(candidateInterest);
    }

    async findAll(): Promise<CandidateInterest[]> {
        return this.repository.find();
    }

    async findAllActive(): Promise<CandidateInterest[]> {
        return this.repository.find({
            where: { isActive: true },
            relations: { employer: true, cv: true },
        });
    }

    async findAllByEmployerId(employerId: number): Promise<CandidateInterest[]> {
        return this.repository.createQueryBuilder("interest")
            .leftJoinAndSelect("interest.employer", "employer")
            .leftJoinAndSelect("interest.cv", "cv")
            .where("employer.id = :employerId", { employerId })
            .andWhere("interest.isActive = :isActive", { isActive: true })
            .getMany();
    }

    async findAllByCandidateId(candidateId: number): Promise<CandidateInterest[]> {
        return this.repository.createQueryBuilder("interest")
            .leftJoinAndSelect("interest.employer", "employer")
            .leftJoinAndSelect("interest.cv", "cv")
            .leftJoin("cv.belongsTo", "candidate")
            .where("candidate.id = :candidateId", { candidateId })
            .andWhere("interest.isActive = :isActive", { isActive: true })
            .getMany();
    }

    async findById(id: number): Promise<CandidateInterest | null> {
        return this.repository.findOne({
            where: { id },
            relations: { employer: { user: true }, cv: true },
        });
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.delete(id);
    }
}