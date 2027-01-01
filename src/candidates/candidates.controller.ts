
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param, 
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../auth/types/auth.decorators';
import { CandidatesService } from './candidates.service';
import { CandidateDto } from './dto/candidate.dto';
import { CandidateSaveDto } from './dto/candidate.save.dto';
import { CandidateMapper } from './dto/candidate.mapper';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { UserRole } from '../users/enums/user-role.enum';

@Controller('candidates')
export class CandidatesController {
    constructor(
        private readonly service: CandidatesService,
        private readonly mapper: CandidateMapper,
    ) {}

    @Post()
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiCreatedResponse({ type: CandidateDto })
    async create(@Body() candidate: CandidateSaveDto): Promise<CandidateDto> {
        const saved = await this.service.create(this.mapper.mapDtoToEntity(candidate));
        return this.mapper.mapEntityToDto(saved);
    }

    @Get()
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiOkResponse({ type: CandidateDto, isArray: true })
    async getAll(): Promise<CandidateDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllActiveCandidates()
        );
    }

    @Get(':id')
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiOkResponse({ type: CandidateDto })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<CandidateDto> {
        return this.mapper.mapEntityToDto(await this.service.getActiveUserById(id));
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Patch(':id/activate')
    @HttpCode(HttpStatus.NO_CONTENT)
    async activate(@Param('id', ParseIntPipe) id: number): Promise<void> {
        await this.service.activateById(id);
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        await this.service.deleteById(id);
    }
}