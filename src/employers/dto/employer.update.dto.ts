import { ApiProperty } from '@nestjs/swagger';
import { EmploerVerificiationStatus } from '../enums/emploer-verification-status.enum';
import { IsEnum } from 'class-validator';

export class EmployerUpdateDto {
  @ApiProperty({ enum: EmploerVerificiationStatus, required: true })
  @IsEnum(EmploerVerificiationStatus)
  verificationStatus: EmploerVerificiationStatus;
}
