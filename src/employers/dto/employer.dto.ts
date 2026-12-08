import { ApiProperty } from '@nestjs/swagger';
import { EmploerVerificiationStatus } from '../enums/emploer-verification-status.enum';

export class EmployerDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: true, nullable: false, type: Number })
  user_id: number;

  @ApiProperty({ enum: EmploerVerificiationStatus })
  verificationStatus: EmploerVerificiationStatus;
}
