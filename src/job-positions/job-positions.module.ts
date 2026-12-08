import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { JobPositionsController } from "./job-positions.controller";
import { JobPosition } from "./job-position.entity";
import { JobPositionsRepository } from "./job-positions.repository";
import { JobPositionsService } from "./job-positions.service";
import { JobPositionMapper } from "./dto/job-position.mapper";

@Module({
    controllers: [JobPositionsController],
    imports: [TypeOrmModule.forFeature([JobPosition])],
    providers: [JobPositionsRepository, JobPositionsService, JobPositionMapper],
})

export class JobPositionsModule{}