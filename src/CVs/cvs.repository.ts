
import { Injectable } from "@nestjs/common";
import { CV } from "./cv.entity";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { CVApprovalStatus } from "./enum/cv-approval-status.enum";
import { Candidate } from "../candidates/candidate.entity";
import { ConflictException } from "@nestjs/common";
import { EntityNotFoundException } from "../exceptions/types/entity-not-found.exception";


@Injectable()
export class CVsRepository {
    constructor(
        @InjectRepository(CV)
        private readonly repository: Repository<CV>
    ) {}

    async save(cv: CV): Promise<CV> {
        return this.repository.save(cv);
    }

    async createAndLink(cv: CV): Promise<CV> {
        return this.repository.manager.transaction(async (manager) => {
            const candidates = manager.getRepository(Candidate);
            const candidate = await candidates.findOne({
                where: { id: cv.candidate_id },
                lock: { mode: 'pessimistic_write' },
            });
            if (!candidate) throw new EntityNotFoundException(Candidate.name, cv.candidate_id);
            if (candidate.cv_id != null) throw new ConflictException('Candidate already has a CV');

            const saved = await manager.getRepository(CV).save(cv);
            await candidates.update(candidate.id, { cv_id: saved.id });
            return saved;
        });
    }

    async findAllActive(): Promise<CV[]> {
        return this.repository.findBy({ approvalStatus: CVApprovalStatus.APPROVED });
    }

    async findById(id: number): Promise<CV| null> {
        return this.repository.findOne({ 
            where: { id },
            relations: {'belongsTo': true}
        });
    }

    async findByUserId(userId: number): Promise<CV | null> {
        return this.repository.createQueryBuilder("cv")
            .leftJoinAndSelect("cv.belongsTo", "candidate")
            .leftJoinAndSelect("candidate.user", "user")
            .where("user.id = :userId", { userId })
            .getOne();
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.manager.transaction(async (manager) => {
            await manager.getRepository(Candidate).update({ cv_id: id }, { cv_id: null });
            await manager.getRepository(CV).delete(id);
        });
    }
}