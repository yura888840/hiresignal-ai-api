import { CandidateInterestController } from "./candidate-interest.controller";
import { Module } from "@nestjs/common";
import { CandidateInterestsRepository } from "./candidate-interests.repository";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CandidateInterest } from "./candidate-interest.entity";
import { CandidateInterestService } from "./candidate-interest.service";
import { CandidateInterestMapper } from "./dto/candidate-interest.mapper";

@Module({
    controllers: [CandidateInterestController],
    providers: [CandidateInterestsRepository, CandidateInterestService, CandidateInterestMapper],
    imports: [TypeOrmModule.forFeature([CandidateInterest])],
})

export class CandidateInterestModuleModule{}