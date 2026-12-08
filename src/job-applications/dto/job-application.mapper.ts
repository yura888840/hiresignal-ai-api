import { Injectable } from '@nestjs/common';
import { CV } from '../../CVs/cv.entity';
import { JobPosition } from '../../job-positions/job-position.entity';
import { JobApplication } from '../job-application.entity';
import { JobApplicationDto } from './job-application.dto';
import { JobApplicationSaveDto } from './job-application.save.dto';
import { JobApplicationUpdateDto } from './job-application.update.dto';

@Injectable()
export class JobApplicationMapper {
  mapEntityToDto(entity: JobApplication): JobApplicationDto {
    const dto = new JobApplicationDto();

    dto.id = entity.id;
    dto.status = entity.status;
    dto.cv_id = entity.cv_id;
    dto.position_id = entity.position_id;

    return dto;
  }

  mapDtoToEntity(dto: JobApplicationSaveDto): JobApplication {
    const entity = new JobApplication();

    entity.cv_id = dto.cv_id;
    entity.position_id = dto.position_id;
    entity.cv = Object.assign(new CV(), { id: dto.cv_id });
    entity.position = Object.assign(new JobPosition(), { id: dto.position_id });
    entity.status = dto.status;

    return entity;
  }

  mapUpdateDtoToEntity(dto: JobApplicationUpdateDto): Partial<JobApplication> {
    const changes: Partial<JobApplication> = {};

    changes.status = dto.status;

    return changes;
  }

  mapEntityListToDtoList(entities: JobApplication[]): JobApplicationDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
