import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../users/enums/user-role.enum';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../types/auth.decorators';
import { User } from '../../users/user.entity';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const targets = [context.getHandler(), context.getClass()];

        if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
            return true;
        }

        const requiredRoles: UserRole[] | undefined =
            this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, targets);

        const request = context.switchToHttp().getRequest();
        const user: User | undefined = request.user;

        if (!user) {
            throw new UnauthorizedException('Unauthorized');
        }

        // Routes that declare no roles are denied
        return requiredRoles?.includes(user.role) ?? false;
    }
}
