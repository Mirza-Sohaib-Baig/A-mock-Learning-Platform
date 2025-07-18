import {
    Controller,
    Post,
    Body,
    Get,
    Param,
    Put,
    Delete,
    Patch,
    UseGuards,
    Query,
} from '@nestjs/common';
import { UsersService } from '../services/users.service';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { User } from '../entities/user.entity';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
    ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { NotFoundException } from '@nestjs/common';

@ApiTags('Users')
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Post()
    @UseGuards(JwtAuthGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create a new user with optional roles' })
    @ApiResponse({ status: 201, description: 'User created successfully', type: User })
    @ApiResponse({ status: 400, description: 'Bad request' })
    @ApiResponse({ status: 409, description: 'Conflict - unique constraint violation' })
    async create(@Body() createUserDto: CreateUserDto): Promise<User> {
        return this.usersService.create(createUserDto);
    }

    @Get()
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get all users' })
    @ApiResponse({ status: 200, description: 'List of users', type: [User] })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'search', required: false, type: String })
    @ApiQuery({ name: 'role', required: false, type: String })
    @ApiQuery({ name: 'domain', required: false, type: String })
    async findAll(
        @Query('page') page = 1,
        @Query('limit') limit = 10,
        @Query('search') search = '',
        @Query('role') role = 'all',
        @Query('domain') domain = 'all',
    ): Promise<{
        items: User[];
        total: number;
    }> {
        return this.usersService.findAll({ page, limit, search, role, domain });
    }


    @Get(':id')
    //   @UseGuards(JwtAuthGuard, RolesGuard)
    //   @Roles(Role.Admin, Role.User)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get a user by ID' })
    @ApiResponse({ status: 200, description: 'User found', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    async findOne(@Param('id') userId: string): Promise<User> {
        return this.usersService.findOne(userId);
    }

    @Put(':id')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin, Role.User)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Update a user and optionally assign roles' })
    @ApiResponse({ status: 200, description: 'User updated successfully', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    @ApiResponse({ status: 409, description: 'Conflict - unique constraint violation' })
    async update(
        @Param('id') userId: string,
        @Body() updateUserDto: UpdateUserDto,
    ): Promise<User> {
        return this.usersService.update(userId, updateUserDto);
    }

    @Delete(':id')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Delete a user' })
    @ApiResponse({ status: 200, description: 'User deleted successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    async remove(@Param('id') userId: string): Promise<void> {
        return this.usersService.delete(userId);
    }

    @Patch(':id/last-active')
    //    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Update user last active timestamp' })
    @ApiResponse({ status: 200, description: 'Last active updated' })
    async updateLastActive(@Param('id') userId: string): Promise<User> {
        return this.usersService.updateLastActive(userId);
    }

    @Get('by-email/:email')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get user by email' })
    @ApiResponse({ status: 200, description: 'User found', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    async findByEmail(@Param('email') email: string): Promise<User> {
        const user = await this.usersService.findByEmail(email);
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    @Get('by-username/:username')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get user by username' })
    @ApiResponse({ status: 200, description: 'User found', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    async findByUsername(@Param('username') username: string): Promise<User> {
        const user = await this.usersService.findByUsername(username);
        if (!user) throw new NotFoundException('User not found');
        return user;
    }
}
