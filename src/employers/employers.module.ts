import { Module } from "@nestjs/common";
import { EmployersController } from "./employers.controller";
import { EmployersRepository } from "./employers.repository";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Employer } from "./employer.entity";
import { EmployersService } from "./employers.service";
import { EmployerMapper } from "./dto/employer.mapper";

@Module({
    controllers: [EmployersController],
    providers: [EmployersRepository, EmployersService, EmployerMapper],
    imports: [TypeOrmModule.forFeature([Employer])],
})
export class EmployersModule{}