import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class JobPositionUpdateDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(2, 5000)
  desc?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  location?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  salary?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(2, 5000)
  requirements?: string;
}
