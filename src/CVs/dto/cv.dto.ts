import { ApiProperty } from '@nestjs/swagger';
import { CVApprovalStatus } from '../enum/cv-approval-status.enum';

export class CVDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  
  candidate_id: number;

  @ApiProperty()
  desiredPosition: string;

  @ApiProperty()
  skills: string;

  @ApiProperty()
  experience: string;

  @ApiProperty({ enum: CVApprovalStatus })
  approvalStatus: CVApprovalStatus;
}
