import { ApiProperty } from '@nestjs/swagger';
import { JobApplicationStatus } from '../enums/job-application-status.enum';
import { IsEnum } from 'class-validator';

export class JobApplicationUpdateDto {
  @ApiProperty({ enum: JobApplicationStatus, required: true })
  @IsEnum(JobApplicationStatus)
  status: JobApplicationStatus;
}
