import { Module } from "@nestjs/common";
import { CvsController } from "./cvs.controller";
import { CV } from "./cv.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CVsRepository } from "./cvs.repository";
import { CVsService } from "./cvs.service";
import { CVMapper } from "./dto/cv.mapper";

@Module({
  controllers: [CvsController],
  imports: [TypeOrmModule.forFeature([CV])],
  providers: [CVsRepository, CVsService, CVMapper],
})

export class CVsModule{}