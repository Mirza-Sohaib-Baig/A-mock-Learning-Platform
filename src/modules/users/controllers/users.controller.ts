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
  Put,
  Request,
} from '@nestjs/common';
import { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { UsersService } from '../services/users.service';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { CreateUserAdminDto } from '../dto/create-user-admin.dto';
import { ExportUsersCsvDto } from '../dto/export-users-csv.dto';
import { QuickStatsResponseDto } from '../dto/quick-stats.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';
import { User } from '../entities/user.entity';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { USER_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { DeleteAccountDto } from '../dto/delete-account.dto';
import { ToggleThemeDto, ThemeResponseDto } from '../dto/toggle-theme.dto';
import { UserDropdownItemDto } from '../dto/user-dropdown.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new user with optional roles' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    type: User,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - unique constraint violation',
  })
  async create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  @Post('admin')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new admin user' })
  @ApiResponse({
    status: 201,
    description: 'Admin user created successfully',
    type: User,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - unique constraint violation',
  })
  async createAdmin(
    @Body() createUserAdminDto: CreateUserAdminDto,
    @Request() req: any,
  ): Promise<{ user: User; password: string }> {
    // Get frontend URL from request headers (Origin or Referer)
    let frontendUrl = req.get('origin') || req.get('referer');
    
    // If no Origin/Referer, fallback to empty string
    if (frontendUrl) {
      // Remove trailing slash and path from referer if present
      try {
        const url = new URL(frontendUrl);
        frontendUrl = `${url.protocol}//${url.host}`;
      } catch (e) {
        // If URL parsing fails, use as is
      }
    }
    
    return this.usersService.createAdminUser(createUserAdminDto, req.user, frontendUrl);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all users with pagination and filtering' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination (1-indexed)',
    example: 1,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
    type: Number,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'General search across multiple user fields (name, email, etc.)',
    example: 'john',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    description: "Filter by user's full name (partial match supported)",
    example: 'John Doe',
  })
  @ApiQuery({
    name: 'phoneNumber',
    required: false,
    description: 'Filter by phone number (partial match supported)',
    example: '+1234567890',
  })
  @ApiQuery({
    name: 'role',
    required: false,
    description: 'Filter by role name (exact match)',
    example: 'Student',
  })
  @ApiQuery({
    name: 'department',
    required: false,
    description: 'Filter by department (exact match)',
    example: 'Engineering',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by user account status',
    example: 'Active',
    enum: ['Active', 'Inactive'],
  })
  @ApiQuery({
    name: 'employmentStatus',
    required: false,
    description: 'Filter by employment status',
    example: 'employed-full-time',
    enum: ['employed-full-time', 'employed-part-time', 'unemployed'],
  })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID (UUID). If provided, returns users for that organization only.',
    example: 'def311e3-c619-4876-b547-b2e376a6aaba',
  })
  @ApiQuery({
    name: 'joinDateFrom',
    required: false,
    description: 'Filter users who joined on or after this date (YYYY-MM-DD)',
    example: '2024-01-01',
  })
  @ApiQuery({
    name: 'joinDateTo',
    required: false,
    description: 'Filter users who joined on or before this date (YYYY-MM-DD)',
    example: '2024-12-31',
  })
  @ApiQuery({
    name: 'domain',
    required: false,
    description: 'Filter by domain',
  })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('name') name?: string,
    @Query('phoneNumber') phoneNumber?: string,
    @Query('role') role?: string,
    @Query('department') department?: string,
    @Query('status') status?: string,
    @Query('employmentStatus') employmentStatus?: string,
    @Query('organizationId') organizationId?: string,
    @Query('joinDateFrom') joinDateFrom?: string,
    @Query('joinDateTo') joinDateTo?: string,
    @Query('domain') domain?: string,
    @Request() req?: any,
  ) {
    return this.usersService.findAll(
      {
        page,
        limit,
        search,
        name,
        phoneNumber,
        role,
        department,
        status,
        employmentStatus,
        organizationId,
        joinDateFrom,
        joinDateTo,
        domain,
      },
      req?.user,
    );
  }

  @Get('by-role/:role')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get users by role for dropdown',
    description:
      'Returns users with specified role, returning only userId and full name for dropdown purposes. Special case: When requesting "Student" role, also includes "Learner" role users. For "Coach" role: Returns coaches based on baseRoleId matching, filtered by organization for non-superadmin users. For other roles (e.g., Instructor): If organizationId query parameter is provided, filters users by that organization. If not provided: superadmin sees all users, non-superadmin users see only users from their organizations.',
  })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
    type: [UserDropdownItemDto],
  })
  @ApiParam({
    name: 'role',
    description:
      'Role name (e.g., Instructor, Admin, Learner, Student, Coach). Note: Student role will also return Learner role users. Coach role uses baseRoleId matching and organization filtering.',
    example: 'Coach',
  })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter users by organization ID. When provided, only users belonging to this organization will be returned (applies to both superadmin and regular users). When not provided: superadmin sees all users, non-superadmin users see only users from their organizations.',
    example: '1b6fcfea-af5c-4daa-8c71-e6e3194763d7',
  })
  async getUsersByRole(
    @Param('role') role: string,
    @Query('organizationId') organizationId?: string,
    @Request() req?: any,
  ): Promise<Array<{ userId: string; fullName: string }>> {
    return this.usersService.getUsersByRole(role, req?.user, organizationId);
  }

  @Get('test-email')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Test email functionality' })
  @ApiResponse({ status: 200, description: 'Email test result' })
  async testEmail(@Query('email') email: string) {
    const emailService = this.usersService['emailService'];
    const provider = emailService.getProvider();
    const result = await emailService.sendUserCredentials({
      email: email || 'test@example.com',
      password: 'TestPassword123!',
      fullName: 'Test User',
    });

    return {
      success: result,
      message: result ? 'Email sent successfully' : 'Email sending failed',
      provider: provider,
      timestamp: new Date().toISOString(),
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
        timestamp: new Date().toISOString(),
      };
    }

    const provider = emailService.getProvider();
    const result = await emailService.sendUserCredentials({
      email: email || 'test@example.com',
      password: 'TestPassword123!',
      fullName: 'Test User',
    });

    return {
      success: result,
      message: result ? 'Email sent successfully' : 'Email sending failed',
      provider: provider,
      timestamp: new Date().toISOString(),
    };
  }

  // ===== QUICK STATS =====

  @Get('quick-stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Get user quick stats (courses completed, certificates earned, study streak)',
  })
  @ApiResponse({
    status: 200,
    description: 'Quick stats retrieved successfully',
    type: QuickStatsResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getQuickStats(@Request() req): Promise<QuickStatsResponseDto> {
    return this.usersService.getQuickStats(req.user.userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiResponse({ status: 200, description: 'User found', type: User })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(
    @Param('id') userId: string,
    @Request() req: any,
  ): Promise<User> {
    return this.usersService.findOne(userId, req.user);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a user and optionally assign roles' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    type: User,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - unique constraint violation',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Cannot assign superadmin role',
  })
  async update(
    @Param('id') userId: string,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: any,
  ): Promise<User> {
    return this.usersService.update(userId, updateUserDto, req.user);
  }

  @Delete('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete own user account',
    description:
      'Allows authenticated users to permanently delete their own account. This action cannot be undone.',
  })
  @ApiResponse({ status: 200, description: 'Account deleted successfully' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid confirmation',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async deleteOwnAccount(
    @Request() req,
    @Body() deleteAccountDto?: DeleteAccountDto,
  ): Promise<{ message: string }> {
    // Validate authentication
    if (!req.user || !req.user.userId) {
      throw new UnauthorizedException(
        'User not authenticated or user ID not found',
      );
    }

    await this.usersService.deleteOwnAccount(req.user.userId, deleteAccountDto);
    return {
      message: 'Account deleted successfully',
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_DELETE)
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
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user status (active/inactive)' })
  @ApiResponse({
    status: 200,
    description: 'User status updated successfully',
    type: User,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateStatus(
    @Param('id') userId: string,
    @Body() updateUserStatusDto: UpdateUserStatusDto,
  ): Promise<User> {
    return this.usersService.updateStatus(userId, updateUserStatusDto.status);
  }

  @Post(':id/reset-password')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reset user password and send via email' })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resetPassword(
    @Param('id') userId: string,
    @Request() req: any,
  ): Promise<{ user: User; password: string }> {
    // Get frontend URL from request headers (Origin or Referer)
    let frontendUrl = req.get('origin') || req.get('referer');
    
    // If no Origin/Referer, fallback to empty string
    if (frontendUrl) {
      // Remove trailing slash and path from referer if present
      try {
        const url = new URL(frontendUrl);
        frontendUrl = `${url.protocol}//${url.host}`;
      } catch (error) {
        // If URL parsing fails, use as is
      }
    } else {
      frontendUrl = '';
    }
    
    return this.usersService.resetPassword(userId, frontendUrl);
  }

  @Get('by-email/:email')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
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
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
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
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Assign roles to a user' })
  @ApiResponse({
    status: 200,
    description: 'Roles assigned successfully',
    type: User,
  })
  @ApiResponse({ status: 404, description: 'User or role not found' })
  async assignRoles(
    @Param('id') userId: string,
    @Body() body: { roleIds: string[] },
  ): Promise<User> {
    return this.usersService.assignRoles(userId, body.roleIds);
  }

  @Delete(':id/roles')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove roles from a user' })
  @ApiResponse({
    status: 200,
    description: 'Roles removed successfully',
    type: User,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async removeRoles(
    @Param('id') userId: string,
    @Body() body: { roleIds: string[] },
  ): Promise<User> {
    return this.usersService.removeRoles(userId, body.roleIds);
  }

  @Get(':id/roles')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user roles' })
  @ApiResponse({
    status: 200,
    description: 'User roles retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserRoles(@Param('id') userId: string) {
    return this.usersService.getUserRoles(userId);
  }

  @Get(':id/permissions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get user permissions (from roles and direct assignments)',
  })
  @ApiResponse({
    status: 200,
    description: 'User permissions retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserPermissions(@Param('id') userId: string) {
    const permissions = await this.usersService.getUserPermissions(userId);
    return { permissions };
  }

  @Patch('me/theme')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Toggle or set user theme preference',
    description:
      'Toggle between dark and light themes, or set to a specific theme. If no theme is provided in the body, it will toggle the current theme.',
  })
  @ApiResponse({
    status: 200,
    description: 'Theme updated successfully',
    type: ThemeResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User profile not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async toggleTheme(
    @Request() req,
    @Body() toggleThemeDto?: ToggleThemeDto,
  ): Promise<ThemeResponseDto> {
    // Validate authentication
    if (!req.user || !req.user.userId) {
      throw new UnauthorizedException(
        'User not authenticated or user ID not found',
      );
    }

    return this.usersService.toggleTheme(req.user.userId, toggleThemeDto);
  }

  @Get('me/theme')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current user theme preference',
    description:
      'Retrieve the current theme setting for the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'Theme retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        theme: {
          type: 'string',
          enum: ['dark', 'light'],
          example: 'dark',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User profile not found' })
  async getCurrentTheme(@Request() req): Promise<{ theme: 'dark' | 'light' }> {
    // Validate authentication
    if (!req.user || !req.user.userId) {
      throw new UnauthorizedException(
        'User not authenticated or user ID not found',
      );
    }

    return this.usersService.getCurrentTheme(req.user.userId);
  }

  @Post('export-csv')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export users to CSV file',
    description: 'Export specific users by IDs or all users to CSV format',
  })
  @ApiResponse({
    status: 200,
    description: 'CSV file generated successfully',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid parameters' })
  @ApiResponse({ status: 404, description: 'No users found for export' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async exportUsersCsv(
    @Body() exportDto: ExportUsersCsvDto,
    @Res() res: Response,
  ): Promise<void> {
    const { csvContent, filename } =
      await this.usersService.exportUsersCsv(exportDto);

    // Set response headers for file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', Buffer.byteLength(csvContent, 'utf8'));

    // Send the CSV content
    res.send(csvContent);
  }
}
