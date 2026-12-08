import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsPositive } from 'class-validator';

export class CandidateInterestSaveDto {
  @ApiProperty({ required: true, type: Number })
  @IsInt()
  @IsPositive()
  employer_id: number;

  @ApiProperty({ required: true, type: Number })
  @IsInt()
  @IsPositive()
  cv_id: number;

  @ApiProperty({ required: true })
  @IsBoolean()
  isActive: boolean;
}
