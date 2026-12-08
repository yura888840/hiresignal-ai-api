import { Injectable } from '@nestjs/common';
import { CV } from '../../CVs/cv.entity';
import { User } from '../../users/user.entity';
import { Candidate } from '../candidate.entity';
import { CandidateDto } from './candidate.dto';
import { CandidateSaveDto } from './candidate.save.dto';

@Injectable()
export class CandidateMapper {
  mapEntityToDto(entity: Candidate): CandidateDto {
    const dto = new CandidateDto();
    dto.id = entity.id;
    dto.status = entity.status;

    const userId = entity.user_id ?? entity.user?.id;
    const cvId = entity.cv_id ?? entity.cv?.id;
    if (userId !== undefined) dto.user_id = userId;
    if (cvId !== undefined) dto.cv_id = cvId;
    
    return dto;
  }

  mapDtoToEntity(dto: CandidateSaveDto): Candidate {
    const entity = new Candidate();

    entity.user_id = dto.user_id;
    // entity.cv_id = dto.cv_id;
    const user = new User();
    user.id = dto.user_id;
    entity.user = user;

    const cv = new CV();
    // cv.id = dto.cv_id;
    entity.cv = cv;

    if (dto.status !== undefined) entity.status = dto.status;
    return entity;
  }

  mapEntityListToDtoList(entities: Candidate[]): CandidateDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
