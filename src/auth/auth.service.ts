import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
    constructor(private readonly userService: UsersService) {}

    async getAuthenticatedUser(
        email: string,
        password: string,
    ): Promise<User | null> {
        return this.authenticate(email, password);
    }

    async authenticate(email: string, password: string): Promise<User | null> {
        const user = await this.userService.findByLogin(email);
        if (!user || !user.active) {
            return null;
        }

        const isMatch = await bcrypt.compare(password, user.password);
        return isMatch ? user : null;
    }
}
