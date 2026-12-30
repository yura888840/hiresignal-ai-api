import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { UserRole } from '../users/enums/user-role.enum';

// To generate access token secret
// node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
@Injectable()
export class TokenService {
    private readonly accessSecret: string;
    private readonly refreshSecret: string;
    private readonly emailSecret: string;

    constructor(private readonly configService: ConfigService) {
        this.accessSecret = this.configService.getOrThrow('JWT_ACCESS_SECRET');
        this.refreshSecret =
            this.configService.getOrThrow('JWT_REFRESH_SECRET');
        this.emailSecret = this.configService.getOrThrow('JWT_EMAIL_SECRET');
    }

    generateAceessToken(role: UserRole): string {
        return jwt.sign({ role }, this.accessSecret, {
            expiresIn: '12h',
        });
    }
}
