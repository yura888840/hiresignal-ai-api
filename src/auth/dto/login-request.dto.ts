import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class LoginRequestDto {
    @ApiProperty({ example: 'user@example.com' })
    @IsEmail()
    readonly email: string;

    @ApiProperty({ example: 'password123' })
    @IsNotEmpty()
    readonly password: string;
}
