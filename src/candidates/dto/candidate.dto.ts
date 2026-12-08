import { ApiProperty } from '@nestjs/swagger';
import { CandidateStatus } from '../enums/candidate-status.enum';

export class CandidateDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: false })
  user_id: number;

  @ApiProperty({ required: false })
  cv_id?: number;

  @ApiProperty({ enum: CandidateStatus })
  status: CandidateStatus;
}
