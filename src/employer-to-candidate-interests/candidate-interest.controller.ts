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
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { CandidateInterestService } from './candidate-interest.service';
import { CandidateInterestDto } from './dto/candidate-interest.dto';
import { CandidateInterestSaveDto } from './dto/candidate-interest.save.dto';
import { CandidateInterestUpdateDto } from './dto/candidate-interest.update.dto';
import { CandidateInterestMapper } from './dto/candidate-interest.mapper';
import { UserRole } from '../users/enums/user-role.enum';
import { Roles } from '../auth/types/auth.decorators';

@Controller('candidate-interests')
export class CandidateInterestController {
    constructor(
        private readonly service: CandidateInterestService,
        private readonly mapper: CandidateInterestMapper,
    ) {}

    @Post()
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiCreatedResponse({ type: CandidateInterestDto })
    async create(
        @Body() interest: CandidateInterestSaveDto,
    ): Promise<CandidateInterestDto> {
        const saved = await this.service.create(
            this.mapper.mapDtoToEntity(interest),
        );
        return this.mapper.mapEntityToDto(saved);
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Get()
    @ApiOkResponse({ type: CandidateInterestDto, isArray: true })
    async getAll(): Promise<CandidateInterestDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllActive(),
        );
    }

    @Get('employer/:id')
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiOkResponse({ type: CandidateInterestDto, isArray: true })
    async getAllByEmployer(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<CandidateInterestDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllByEmployer(id),
        );
    }

    @Get('candidate/:id')
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiOkResponse({ type: CandidateInterestDto, isArray: true })
    async getAllByCandidate(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<CandidateInterestDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllByCandidate(id),
        );
    }

    @Get(':id')
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiOkResponse({ type: CandidateInterestDto })
    async getById(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<CandidateInterestDto> {
        return this.mapper.mapEntityToDto(await this.service.getById(id));
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Patch(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() interest: CandidateInterestUpdateDto,
    ): Promise<void> {
        return this.service.update(
            id,
            this.mapper.mapUpdateDtoToEntity(interest),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.deleteById(id);
    }
}
