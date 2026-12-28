import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Employer } from "./employer.entity";
import { EmploerVerificiationStatus } from "./enums/emploer-verification-status.enum";

@Injectable()
export class EmployersRepository {
    constructor(
        @InjectRepository(Employer)
        private readonly repository: Repository<Employer>
    ) {}

    async save(user: Employer): Promise<Employer> {
        return this.repository.save(user);
    }

    async findAllActive(): Promise<Employer[]> {
        return this.repository.find({
            where: { verificationStatus: EmploerVerificiationStatus.CONFIRMED },
            relations: { user: true },
        });
    }

    async findById(id: number): Promise<Employer | null> {
        return this.repository.findOne({ 
            where: { id },
            relations: {'user': true}
        });
    }

    async deleteById(id: number): Promise<void> {
        await this.repository.delete(id);
    }
}
