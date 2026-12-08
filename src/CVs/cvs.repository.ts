
import { Injectable } from "@nestjs/common";
import { CV } from "./cv.entity";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { CVApprovalStatus } from "./enum/cv-approval-status.enum";


@Injectable()
export class CVsRepository {
    constructor(
        @InjectRepository(CV)
        private readonly repository: Repository<CV>
    ) {}

    async save(cv: CV): Promise<CV> {
        return this.repository.save(cv);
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
        await this.repository.delete(id);
    }
}