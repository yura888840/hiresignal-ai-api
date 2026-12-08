import { ApiProperty } from '@nestjs/swagger';
import { CVApprovalStatus } from '../enum/cv-approval-status.enum';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CVUpdateDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  desiredPosition?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  skills?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  experience?: string;

  @ApiProperty({ enum: CVApprovalStatus, required: false })
  @IsOptional()
  @IsEnum(CVApprovalStatus)
  approvalStatus?: CVApprovalStatus;
}
