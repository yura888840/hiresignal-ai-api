import { ApiProperty } from '@nestjs/swagger';

export class CandidateInterestDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: true, nullable: false, type: Number })
  employer_id: number;

  @ApiProperty({ required: true, nullable: false, type: Number })
  cv_id: number;

  @ApiProperty()
  isActive: boolean;
}
