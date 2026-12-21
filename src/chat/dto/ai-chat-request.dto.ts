import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Validate } from 'class-validator';

export class AiChatRequestDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    message: string;
}
