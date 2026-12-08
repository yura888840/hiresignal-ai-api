import { Injectable } from '@nestjs/common';
import { User } from '../../users/user.entity';
import { Employer } from '../employer.entity';
import { EmployerDto } from './employer.dto';
import { EmployerSaveDto } from './employer.save.dto';
import { EmployerUpdateDto } from './employer.update.dto';

@Injectable()
export class EmployerMapper {

  mapEntityToDto(entity: Employer): EmployerDto {
    const dto = new EmployerDto();
    dto.id = entity.id;
    dto.verificationStatus = entity.verificationStatus;
    dto.user_id = entity.user.id;

    return dto;
  }

  mapDtoToEntity(dto: EmployerSaveDto): Employer {
    const entity = new Employer();

    entity.user = Object.assign(new User(), { id: dto.user_id });
    if (dto.verification_status !== undefined) {
      entity.verificationStatus = dto.verification_status;
    }
    return entity;
  }

  mapUpdateDtoToEntity(dto: EmployerUpdateDto): Partial<Employer> {
    const changes: Partial<Employer> = {};

    if (dto.verificationStatus !== undefined) {
      changes.verificationStatus = dto.verificationStatus;
    }

    return changes;
  }

  mapEntityListToDtoList(entities: Employer[]): EmployerDto[] {
    return entities.map((entity) => this.mapEntityToDto(entity));
  }
}
