import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { Reflector } from '@nestjs/core';
import { UnauthorizedException } from '../../exceptions/types/unauthorized.exception';
import { IS_PUBLIC_KEY } from '../types/auth.decorators';

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly authService: AuthService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic: boolean = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (isPublic) {
            return true;
        }

        const request: any = context.switchToHttp().getRequest();
        const authHeader: string = request.headers['authorization'];

        if (!authHeader) {
            throw new UnauthorizedException('Unauthorized');
        }

        if (!authHeader.startsWith('Basic ')) {
            throw new UnauthorizedException('Invalid auth header');
        }

        const encodedCredentials: string = authHeader.split(' ')[1];

        // user@test.com:qwerty123
        const credentials: string = Buffer.from(
            encodedCredentials,
            'base64',
        ).toString('utf-8');

        // Only the first colon separates the user ID; passwords may contain more
        const separatorIndex: number = credentials.indexOf(':');

        if (separatorIndex === -1) {
            throw new UnauthorizedException('Invalid auth header');
        }

        const user = await this.authService.getAuthenticatedUser(
            credentials.slice(0, separatorIndex),
            credentials.slice(separatorIndex + 1),
        );

        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        request.user = user;

        return true;
    }
}
