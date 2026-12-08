import { ApiProperty } from '@nestjs/swagger';

export class JobPositionDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: true})
  employer_id: number;

  @ApiProperty()
  title: string;

  @ApiProperty()
  desc: string;

  @ApiProperty()
  location: string;

  @ApiProperty()
  salary: string;

  @ApiProperty()
  requirements: string;

  @ApiProperty()
  approved: boolean;
}
