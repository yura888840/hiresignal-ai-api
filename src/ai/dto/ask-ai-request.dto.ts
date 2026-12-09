import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class AskAiRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  message: string;
}
