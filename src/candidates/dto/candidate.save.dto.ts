import { ApiProperty } from '@nestjs/swagger';
import { CandidateStatus } from '../enums/candidate-status.enum';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';

export class CandidateSaveDto {
  @ApiProperty()
  @IsInt()
  @IsPositive()
  user_id: number;

  @ApiProperty({ required: false, deprecated: true, description: 'Do not provide on creation; create a CV for the candidate instead' })
  @IsOptional()
  @IsInt()
  @IsPositive()
  cv_id?: number;

  @ApiProperty({ enum: CandidateStatus, required: false })
  @IsOptional()
  @IsEnum(CandidateStatus)
  status?: CandidateStatus;
}
