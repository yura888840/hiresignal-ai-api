import { Injectable } from '@nestjs/common';
import { Candidate } from '../../candidates/candidate.entity';
import { CV } from '../cv.entity';
import { CVDto } from './cv.dto';
import { CVSaveDto } from './cv.save.dto';
import { CVUpdateDto } from './cv.update.dto';
import { CVApprovalStatus } from '../enum/cv-approval-status.enum';

@Injectable()
export class CVMapper {
  mapEntityToDto(entity: CV): CVDto {
    const dto = new CVDto();
    const candidateId = entity.candidate_id ?? entity.belongsTo?.id;

    dto.id = entity.id;
    dto.candidate_id = candidateId;
    dto.desiredPosition = entity.desiredPosition;
    dto.skills = entity.skills;
    dto.experience = entity.experience;
    dto.approvalStatus = entity.approvalStatus;
    
    return dto;
  }

  mapDtoToEntity(dto: CVSaveDto): CV {
    const entity = new CV();

    entity.candidate_id = dto.candidate_id;
    entity.belongsTo = Object.assign(new Candidate(), { id: dto.candidate_id });

    if (dto.desiredPosition !== undefined) entity.desiredPosition = dto.desiredPosition;
    if (dto.skills !== undefined) entity.skills = dto.skills;
    if (dto.experience !== undefined) entity.experience = dto.experience;
    entity.approvalStatus = CVApprovalStatus.IN_REVIEW;

    return entity;
  }

  mapUpdateDtoToEntity(dto: CVUpdateDto): Partial<CV> {
    const changes: Partial<CV> = {};

    if (dto.desiredPosition !== undefined) changes.desiredPosition = dto.desiredPosition;
    if (dto.skills !== undefined) changes.skills = dto.skills;
    if (dto.experience !== undefined) changes.experience = dto.experience;
    if (dto.approvalStatus !== undefined) changes.approvalStatus = dto.approvalStatus;

    return changes;
  }

  mapEntityListToDtoList(entities: CV[]): CVDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
