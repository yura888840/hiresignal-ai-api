import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseEnumPipe,
    ParseIntPipe,
    Patch,
    Post,
    Res,
} from '@nestjs/common';
import { UserRole } from './enums/user-role.enum';
import { UsersService } from './users.service';
import { UserDto } from './dto/user.dto';
import { UserSaveDto } from './dto/user-save.dto';
import { UserUpdateDto } from './dto/user-update.dto';
import { ApiOkResponse } from '@nestjs/swagger';
import { Public, Roles } from '../auth/types/auth.decorators';

@Controller('users')
export class UsersController {
    constructor(private readonly service: UsersService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @Roles(UserRole.ADMIN)
    @ApiOkResponse({
        type: UserDto,
    })
    async create(@Body() saveDto: UserSaveDto): Promise<UserDto> {
        return this.service.create(saveDto);
    }

    @Get()
    @Public()
    @Roles(UserRole.ADMIN)
    @ApiOkResponse({
        type: UserDto,
        isArray: true,
    })
    async getAll(): Promise<UserDto[]> {
        return this.service.getAllActiveUsers();
    }

    @Get(':id')
    @Roles(UserRole.ADMIN)
    @ApiOkResponse({
        type: UserDto,
    })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<UserDto> {
        return this.service.getActiveUserById(id);
    }

    @Patch(':id')
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE, UserRole.EMPLOYER)
    @HttpCode(HttpStatus.NO_CONTENT)
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UserUpdateDto,
    ): Promise<void> {
        await this.service.update(id, updateDto);
    }

    @Delete(':id')
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE, UserRole.EMPLOYER)
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        await this.service.deleteById(id);
    }

    @Patch(':id/restore')
    @Roles(UserRole.ADMIN, UserRole.CANDIDATE, UserRole.EMPLOYER)
    @HttpCode(HttpStatus.NO_CONTENT)
    async restoreById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        await this.service.restoreById(id);
    }

    @Patch(':id/set-role/:role')
    @Roles(UserRole.ADMIN)
    @HttpCode(HttpStatus.NO_CONTENT)
    async setRole(
        @Param('id', ParseIntPipe) id: number,
        @Param('role', new ParseEnumPipe(UserRole)) role: UserRole,
    ): Promise<void> {
        await this.service.setRole(id, role);
    }
}
