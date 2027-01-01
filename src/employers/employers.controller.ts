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
import { EmployersService } from './employers.service';
import { EmployerDto } from './dto/employer.dto';
import { EmployerSaveDto } from './dto/employer.save.dto';
import { EmployerUpdateDto } from './dto/employer.update.dto';
import { EmployerMapper } from './dto/employer.mapper';
import { UserRole } from '../users/enums/user-role.enum';
import { Roles } from '../auth/types/auth.decorators';

@Controller('employers')
export class EmployersController {
    constructor(
        private readonly service: EmployersService,
        private readonly mapper: EmployerMapper,
    ) {}

    @Post()
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @ApiCreatedResponse({ type: EmployerDto })
    async create(@Body() employer: EmployerSaveDto): Promise<EmployerDto> {
        const saved = await this.service.create(
            this.mapper.mapDtoToEntity(employer),
        );
        return this.mapper.mapEntityToDto(saved);
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Get()
    @ApiOkResponse({ type: EmployerDto, isArray: true })
    async getAll(): Promise<EmployerDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllConfirmed(),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Get(':id')
    @ApiOkResponse({ type: EmployerDto })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<EmployerDto> {
        return this.mapper.mapEntityToDto(await this.service.getById(id));
    }
    
    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Patch(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() employer: EmployerUpdateDto,
    ): Promise<void> {
        return this.service.update(
            id,
            this.mapper.mapUpdateDtoToEntity(employer),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.deleteById(id);
    }

    @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
    @Patch(':id/confirm')
    @HttpCode(HttpStatus.NO_CONTENT)
    confirm(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.confirmById(id);
    }
}
