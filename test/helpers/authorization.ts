import { HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { UserRole } from '../../src/users/enums/user-role.enum';
import { DatabaseTestContext } from './database';

export type Route = [
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    allowed: UserRole[],
];

export function itEnforcesRoles(
    context: () => DatabaseTestContext,
    routes: Route[],
): void {
    it.each(routes)('%s %s allows only %j', async (method, path, allowed) => {
        const ctx = context();

        await request(ctx.server)
            [method](path)
            .expect(HttpStatus.UNAUTHORIZED)
            .expect(({ body }) => expect(body.message).toBe('Unauthorized'));

        for (const role of Object.values(UserRole)) {
            const asRole = await ctx.requestAs(role);
            const response = await asRole(ctx.server)[method](path);

            if (allowed.includes(role)) {
                // The handler may still answer 400 or 404 for this empty request
                expect([
                    HttpStatus.UNAUTHORIZED,
                    HttpStatus.FORBIDDEN,
                ]).not.toContain(response.status);
                expect(response.status).toBeLessThan(500);
            } else {
                expect(response.status).toBe(HttpStatus.FORBIDDEN);
                expect(response.body.message).toBe('Forbidden resource');
            }
        }
    });
}
