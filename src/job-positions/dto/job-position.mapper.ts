import { Injectable } from '@nestjs/common';
import { JobPosition } from '../job-position.entity';
import { JobPositionDto } from './job-position.dto';
import { JobPositionSaveDto } from './job-position.save.dto';
import { JobPositionUpdateDto } from './job-position.update.dto';

@Injectable()
export class JobPositionMapper {
  mapEntityToDto(entity: JobPosition): JobPositionDto {
    const dto = new JobPositionDto();

    dto.id = entity.id;
    dto.title = entity.title;
    dto.desc = entity.desc;
    dto.location = entity.location;
    dto.salary = entity.salary;
    dto.requirements = entity.requirements;
    dto.approved = entity.approved;
    dto.employer_id = entity.employer_id;

    return dto;
  }

  mapDtoToEntity(dto: JobPositionSaveDto): JobPosition {
    const entity = new JobPosition();

    entity.title = dto.title;
    entity.desc = dto.desc;
    entity.location = dto.location;
    entity.salary = dto.salary;
    entity.requirements = dto.requirements;
    entity.employer_id = dto.employer_id;

    entity.approved = false; // default value for new job positions
  

    return entity;
  }

  mapUpdateDtoToEntity(dto: JobPositionUpdateDto): Partial<JobPosition> {
    const changes: Partial<JobPosition> = {};


    if (dto.title !== undefined) changes.title = dto.title;
    if (dto.desc !== undefined) changes.desc = dto.desc;
    if (dto.location !== undefined) changes.location = dto.location;
    if (dto.salary !== undefined) changes.salary = dto.salary;
    if (dto.requirements !== undefined) changes.requirements = dto.requirements;

    return changes;
  }

  mapEntityListToDtoList(entities: JobPosition[]): JobPositionDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
