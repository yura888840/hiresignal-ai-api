import { UnauthorizedException } from '../exceptions/types/unauthorized.exception';
import { LoginRequestDto } from './dto/login-request.dto';
import { TokenResponseDto } from './dto/token-response.dto';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { TokenService } from './token.service';
import * as bcrypt from 'bcrypt';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
    constructor(
        private readonly userService: UsersService,
        private readonly tokenService: TokenService,
    ) {}

    async getAuthenticatedUser(
        email: string,
        password: string,
    ): Promise<User | null> {
        return this.authenticate(email, password);
    }

    async authenticate(email: string, password: string): Promise<User | null> {
        const user = await this.userService.findByLogin(email);
        if (!user) {
            if (!user) return null;
        }

        const isMatch = await bcrypt.compare(password, user.password);
        return isMatch ? user : null;
    }

    async login(loginDto: LoginRequestDto): Promise<TokenResponseDto> {
        const user: User | null = await this.authenticate(
            loginDto.email,
            loginDto.password,
        );
        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const accessToken: string = this.tokenService.generateAceessToken(
            user.role,
        );

        const tokenDto = new TokenResponseDto();
        tokenDto.accessToken = accessToken;

        return tokenDto;
    }
}
