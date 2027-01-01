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
import { UserRole } from '../users/enums/user-role.enum';
import {
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiOkResponse,
} from '@nestjs/swagger';
import { CVMapper } from './dto/cv.mapper';
import { CVDto } from './dto/cv.dto';
import { CVSaveDto } from './dto/cv.save.dto';
import { CVUpdateDto } from './dto/cv.update.dto';
import { CVsService } from './cvs.service';

@Controller('cvs')
export class CvsController {
    constructor(
        private readonly service: CVsService,
        private readonly mapper: CVMapper,
    ) {}

    @Post()
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiCreatedResponse({ type: CVDto })
    async create(@Body() saveDto: CVSaveDto): Promise<CVDto> {
        const saved = await this.service.create(
            this.mapper.mapDtoToEntity(saveDto),
        );
        return this.mapper.mapEntityToDto(saved);
    }

    @Get()
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiOkResponse({ type: CVDto, isArray: true })
    async getAll(): Promise<CVDto[]> {
        return this.mapper.mapEntityListToDtoList(
            await this.service.getAllApproved(),
        );
    }

    @Get(':id')
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @ApiOkResponse({ type: CVDto })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<CVDto> {
        return this.mapper.mapEntityToDto(await this.service.getById(id));
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Get('/user/:id')
    @ApiOkResponse({ type: CVDto, nullable: true })
    async getByUserId(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<CVDto | null> {
        const cv = await this.service.getByUserId(id);
        return cv ? this.mapper.mapEntityToDto(cv) : null;
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Patch(':id')
    @ApiNoContentResponse()
    @HttpCode(HttpStatus.NO_CONTENT)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: CVUpdateDto,
    ): Promise<void> {
        return this.service.update(
            id,
            this.mapper.mapUpdateDtoToEntity(updateDto),
        );
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Patch(':id/approve')
    @ApiNoContentResponse()
    @HttpCode(HttpStatus.NO_CONTENT)
    approve(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.approveById(id);
    }

    @Roles(UserRole.ADMIN, UserRole.CANDIDATE)
    @Delete(':id')
    @ApiNoContentResponse()
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.deleteById(id);
    }
}
