import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY: string = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY: string = 'roles';

export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
