import {
    Controller,
    Post,
    HttpCode,
    HttpStatus,
    Body,
    Res,
} from '@nestjs/common';
import { Public } from './types/auth.decorators';
import { LoginRequestDto } from './dto/login-request.dto';
import { AuthService } from './auth.service';
import express from 'express';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() loginRequest: LoginRequestDto,
        @Res({ passthrough: true }) response: express.Response,
    ): Promise<void> {
        const tokenDto = await this.authService.login(loginRequest);

        this.setTokenCookiesToResponse(response, tokenDto.accessToken);
    }

    private setTokenCookiesToResponse(
        response: express.Response,
        accessToken: string,
    ): void {
        response.cookie('access-token', accessToken, {
            httpOnly: true,
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000, // 15 minutes in milliseconds
        });
    }
}
