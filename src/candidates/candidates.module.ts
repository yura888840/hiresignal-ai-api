import { Module } from "@nestjs/common";
import { CandidatesController } from "./candidates.controller";
import { CandidatesRepository } from "./candidates.repository";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Candidate } from "./candidate.entity";
import { CandidatesService } from "./candidates.service";
import { CandidateMapper } from "./dto/candidate.mapper";

@Module({
    controllers: [CandidatesController],
    providers: [CandidatesRepository, CandidatesService, CandidateMapper],
    imports: [
        TypeOrmModule.forFeature([Candidate])
    ],
})

export class CandidatesModule{}