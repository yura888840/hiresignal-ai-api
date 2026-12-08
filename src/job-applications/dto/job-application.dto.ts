import { ApiProperty } from '@nestjs/swagger';
import { JobApplicationStatus } from '../enums/job-application-status.enum';

export class JobApplicationDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: true, nullable: false, type: Number })
  cv_id: number;

  @ApiProperty({ required: true, nullable: false, type: Number })
  position_id: number;

  @ApiProperty({ enum: JobApplicationStatus })
  status: JobApplicationStatus;
}
