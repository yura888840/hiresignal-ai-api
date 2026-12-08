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

import { ApiCreatedResponse, ApiOkResponse } from "@nestjs/swagger";
import { JobApplicationsService } from "./job-applications.service";
import { JobApplicationDto } from "./dto/job-application.dto";
import { JobApplicationSaveDto } from "./dto/job-application.save.dto";
import { JobApplicationUpdateDto } from "./dto/job-application.update.dto";
import { JobApplicationMapper } from "./dto/job-application.mapper";

@Controller('job-applications')
export class JobApplicationController {
    constructor(
        private readonly service: JobApplicationsService,
        private readonly mapper: JobApplicationMapper,
    ) {}

    @Post()
    @ApiCreatedResponse({ type: JobApplicationDto })
    async create(@Body() application: JobApplicationSaveDto): Promise<JobApplicationDto> {
        const saved = await this.service.create(this.mapper.mapDtoToEntity(application));
        return this.mapper.mapEntityToDto(saved);
    }

    @Get()
    @ApiOkResponse({ type: JobApplicationDto, isArray: true })
    async getAll(): Promise<JobApplicationDto[]> {
        return this.mapper.mapEntityListToDtoList(await this.service.getAllApplied());
    }

    @Get(':id')
    @ApiOkResponse({ type: JobApplicationDto })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<JobApplicationDto> {
        return this.mapper.mapEntityToDto(await this.service.getById(id));
    }

    @Get('/employer/:id')
    @ApiOkResponse({ type: JobApplicationDto, isArray: true })
    async getByEmployerId(@Param('id', ParseIntPipe) id: number): Promise<JobApplicationDto[]> {
        return this.mapper.mapEntityListToDtoList(await this.service.getByEmployerId(id));
    }

    @Patch(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    update(
        @Param('id', ParseIntPipe) id: number, 
        @Body() application: JobApplicationUpdateDto
    ): Promise<void> {
        return this.service.update(id, this.mapper.mapUpdateDtoToEntity(application));
    }

    @Patch(':id/approve')
    @HttpCode(HttpStatus.NO_CONTENT)
    approve(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.approveById(id);
    }
    
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.service.deleteById(id);
    }
}