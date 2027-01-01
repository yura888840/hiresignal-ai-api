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
import { JobPositionsService } from './job-positions.service';
import { JobPositionDto } from './dto/job-position.dto';
import { JobPositionSaveDto } from './dto/job-position.save.dto';
import { JobPositionUpdateDto } from './dto/job-position.update.dto';
import { JobPositionMapper } from './dto/job-position.mapper';
import { UserRole } from '../users/enums/user-role.enum';
import { Roles } from '../auth/types/auth.decorators';

@Controller('job-positions')
export class JobPositionsController {
    constructor(
        private readonly service: JobPositionsService,
        private readonly mapper: JobPositionMapper,
    ) {}

    @Post()
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiCreatedResponse({ type: JobPositionDto })
    async create(
        @Body() position: JobPositionSaveDto,
    ): Promise<JobPositionDto> {
        const saved = await this.service.create(
            this.mapper.mapDtoToEntity(position),
        );
        return this.mapper.mapEntityToDto(saved);
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER, UserRole.CANDIDATE)
    @Get()
    @ApiOkResponse({ type: JobPositionDto, isArray: true })
    async getAll(): Promise<JobPositionDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllApproved(),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER, UserRole.CANDIDATE)
    @Get(':id')
    @ApiOkResponse({ type: JobPositionDto })
    async getById(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<JobPositionDto> {
        return this.mapper.mapEntityToDto(await this.service.getById(id));
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Patch(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() position: JobPositionUpdateDto,
    ): Promise<void> {
        return this.service.update(
            id,
            this.mapper.mapUpdateDtoToEntity(position),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Patch(':id/approve')
    @HttpCode(HttpStatus.NO_CONTENT)
    approve(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.approveById(id);
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.deleteById(id);
    }
}
