import { Module } from '@nestjs/common';
import { TokenService } from './token.service';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';

@Module({
    controllers: [AuthController],
    providers: [AuthService, TokenService],
    imports: [UsersModule],
    exports: [TokenService, AuthService],
})
export class AuthModule {}
