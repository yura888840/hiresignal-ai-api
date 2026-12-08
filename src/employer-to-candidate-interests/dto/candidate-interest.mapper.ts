import { Injectable } from '@nestjs/common';
import { CV } from '../../CVs/cv.entity';
import { Employer } from '../../employers/employer.entity';
import { CandidateInterest } from '../candidate-interest.entity';
import { CandidateInterestDto } from './candidate-interest.dto';
import { CandidateInterestSaveDto } from './candidate-interest.save.dto';
import { CandidateInterestUpdateDto } from './candidate-interest.update.dto';

@Injectable()
export class CandidateInterestMapper {
  mapEntityToDto(entity: CandidateInterest): CandidateInterestDto {
    const dto = new CandidateInterestDto();
    dto.id = entity.id;
    dto.isActive = entity.isActive;
    dto.employer_id = entity.employer.id
    dto.cv_id =entity.cv.id;

    return dto;
  }

  mapDtoToEntity(dto: CandidateInterestSaveDto): CandidateInterest {
    const entity = new CandidateInterest();
    entity.employer = Object.assign(new Employer(), { id: dto.employer_id });
    entity.cv = Object.assign(new CV(), { id: dto.cv_id });
    entity.isActive = dto.isActive;
    return entity;
  }

  mapUpdateDtoToEntity(dto: CandidateInterestUpdateDto): Partial<CandidateInterest> {
    return { isActive: dto.isActive };
  }

  mapEntityListToDtoList(entities: CandidateInterest[]): CandidateInterestDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
