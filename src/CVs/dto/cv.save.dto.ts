import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, Validate } from 'class-validator';
import { CandidateValidator } from '../validation/candidate.validator';

export class CVSaveDto {
  @ApiProperty()
  @Validate(CandidateValidator, {
    message: 'Invalid candidate ID'
  })
  candidate_id: number;

  @ApiProperty({ required: true })
  @IsString()
  @MaxLength(255)
  desiredPosition: string;

  @ApiProperty({ required: true })
  @IsString()
  @MaxLength(5000)
  skills: string;

  @ApiProperty({ required: true })
  @IsString()
  @MaxLength(5000)
  experience: string;
}
