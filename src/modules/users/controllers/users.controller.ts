import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  Query, 
  UseGuards,
  Res,
  HttpCode,
  HttpStatus,
  Put
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { UsersService } from '../services/users.service';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { CreateUserAdminDto } from '../dto/create-user-admin.dto';
import { ExportUsersCsvDto } from '../dto/export-users-csv.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { User } from '../entities/user.entity';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { UsersByRoleResponseDto } from '../dto/user-dropdown.dto';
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

    @Post('admin')
    @UseGuards(JwtAuthGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create a new admin user' })
    @ApiResponse({ status: 201, description: 'Admin user created successfully', type: User })
    @ApiResponse({ status: 400, description: 'Bad request' })
    @ApiResponse({ status: 409, description: 'Conflict - unique constraint violation' })
    async createAdmin(@Body() createUserAdminDto: CreateUserAdminDto): Promise<{ user: User; password: string }> {
        return this.usersService.createAdminUser(createUserAdminDto);
    }

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get all users with pagination and filtering' })
    @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
    @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
    @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
    @ApiQuery({ name: 'search', required: false, description: 'Search term' })
    @ApiQuery({ name: 'role', required: false, description: 'Filter by role', example: 'admin' })
    @ApiQuery({ name: 'domain', required: false, description: 'Filter by domain' })
    async findAll(
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 10,
        @Query('search') search?: string,
        @Query('role') role?: string,
        @Query('domain') domain?: string,
    ) {
        return this.usersService.findAll({ page, limit, search, role, domain });
    }

    @Get('by-role/:role')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Get users by role for dropdown',
      description: 'Returns users with specified role, returning only userId and full name for dropdown purposes'
    })
    @ApiResponse({ status: 200, description: 'Users retrieved successfully', type: UsersByRoleResponseDto })
    @ApiParam({ name: 'role', description: 'Role name (e.g., Instructor, Admin, Learner)', example: 'Instructor' })
    async getUsersByRole(@Param('role') role: string): Promise<UsersByRoleResponseDto> {
      return this.usersService.getUsersByRole(role);
    }

    @Get('test-email')
    @UseGuards(JwtAuthGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Test email functionality' })
    @ApiResponse({ status: 200, description: 'Email test result' })
    async testEmail(@Query('email') email: string) {
        const emailService = this.usersService['emailService'];
        const provider = emailService.getProvider();
        const result = await emailService.sendUserCredentials({
            email: email || 'test@example.com',
            password: 'TestPassword123!',
            fullName: 'Test User'
        });

        return {
            success: result,
            message: result ? 'Email sent successfully' : 'Email sending failed',
            provider: provider,
            timestamp: new Date().toISOString()
        };
    }

    @Get('test-email-simple')
    @ApiOperation({ summary: 'Test email functionality (no auth required)' })
    @ApiResponse({ status: 200, description: 'Email test result' })
    async testEmailSimple(@Query('email') email: string) {
        const emailService = this.usersService['emailService'];

        if (!emailService) {
            return {
                success: false,
                message: 'Email service not found',
                provider: 'none',
                timestamp: new Date().toISOString()
            };
        }

        const provider = emailService.getProvider();
        const result = await emailService.sendUserCredentials({
            email: email || 'test@example.com',
            password: 'TestPassword123!',
            fullName: 'Test User'
        });

        return {
            success: result,
            message: result ? 'Email sent successfully' : 'Email sending failed',
            provider: provider,
            timestamp: new Date().toISOString()
        };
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

    @Patch(':id/status')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Update user status (active/inactive)' })
    @ApiResponse({ status: 200, description: 'User status updated successfully', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    async updateStatus(
        @Param('id') userId: string,
        @Body() updateUserStatusDto: UpdateUserStatusDto,
    ): Promise<User> {
        return this.usersService.updateStatus(userId, updateUserStatusDto.status);
    }

    @Post(':id/reset-password')
    // @UseGuards(JwtAuthGuard, RolesGuard)
    // @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Reset user password and send via email' })
    @ApiResponse({ status: 200, description: 'Password reset successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    async resetPassword(@Param('id') userId: string): Promise<{ user: User; password: string }> {
        return this.usersService.resetPassword(userId);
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

    // Role assignment endpoints
    @Post(':id/roles')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Assign roles to a user' })
    @ApiResponse({ status: 200, description: 'Roles assigned successfully', type: User })
    @ApiResponse({ status: 404, description: 'User or role not found' })
    async assignRoles(
        @Param('id') userId: string,
        @Body() body: { roleIds: string[] }
    ): Promise<User> {
        return this.usersService.assignRoles(userId, body.roleIds);
    }

    @Delete(':id/roles')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Remove roles from a user' })
    @ApiResponse({ status: 200, description: 'Roles removed successfully', type: User })
    @ApiResponse({ status: 404, description: 'User not found' })
    async removeRoles(
        @Param('id') userId: string,
        @Body() body: { roleIds: string[] }
    ): Promise<User> {
        return this.usersService.removeRoles(userId, body.roleIds);
    }

    @Get(':id/roles')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get user roles' })
    @ApiResponse({ status: 200, description: 'User roles retrieved successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    async getUserRoles(@Param('id') userId: string) {
        return this.usersService.getUserRoles(userId);
    }

    @Get(':id/permissions')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get user permissions (from roles and direct assignments)' })
    @ApiResponse({ status: 200, description: 'User permissions retrieved successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    async getUserPermissions(@Param('id') userId: string) {
        const permissions = await this.usersService.getUserPermissions(userId);
        return { permissions };
    }

    @Post('export-csv')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Export users to CSV file',
        description: 'Export specific users by IDs or all users to CSV format'
    })
    @ApiResponse({
        status: 200,
        description: 'CSV file generated successfully',
        schema: {
            type: 'string',
            format: 'binary'
        }
    })
    @ApiResponse({ status: 400, description: 'Bad request - invalid parameters' })
    @ApiResponse({ status: 404, description: 'No users found for export' })
    @ApiResponse({ status: 500, description: 'Internal server error' })
    async exportUsersCsv(
        @Body() exportDto: ExportUsersCsvDto,
        @Res() res: Response
    ): Promise<void> {
        const { csvContent, filename } = await this.usersService.exportUsersCsv(exportDto);

        // Set response headers for file download
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', Buffer.byteLength(csvContent, 'utf8'));

        // Send the CSV content
        res.send(csvContent);
    }
}
