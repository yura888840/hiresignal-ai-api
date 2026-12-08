import { ApiProperty } from '@nestjs/swagger';
import { JobApplicationStatus } from '../enums/job-application-status.enum';
import { IsEnum, IsInt, IsPositive } from 'class-validator';

export class JobApplicationSaveDto {
  @ApiProperty({ required: true, type: Number })
  @IsInt()
  @IsPositive()
  cv_id: number;

  @ApiProperty({ required: true, type: Number })
  @IsInt()
  @IsPositive()
  position_id: number;

  @ApiProperty({ enum: JobApplicationStatus, required: true })
  @IsEnum(JobApplicationStatus)
  status: JobApplicationStatus;
}
