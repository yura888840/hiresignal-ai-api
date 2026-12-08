import { ApiProperty } from '@nestjs/swagger';
import { EmploerVerificiationStatus } from '../enums/emploer-verification-status.enum';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';

export class EmployerSaveDto {
  @ApiProperty({ required: true, nullable: false, type: Number })
  @IsInt()
  @IsPositive()
  user_id: number;

  @ApiProperty({
    required: true,
    nullable: false,
    enum: EmploerVerificiationStatus,
  })
  @IsEnum(EmploerVerificiationStatus)
  verification_status: EmploerVerificiationStatus;
}
