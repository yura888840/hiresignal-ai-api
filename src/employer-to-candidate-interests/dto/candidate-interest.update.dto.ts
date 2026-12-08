import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class CandidateInterestUpdateDto {
  @ApiProperty({ required: true })
  @IsBoolean()
  isActive: boolean;
}
