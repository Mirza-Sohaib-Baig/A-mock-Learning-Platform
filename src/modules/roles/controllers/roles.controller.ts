import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Res,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { USER_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { RolesService } from '../services/roles.service';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { UpdateRoleStatusDto } from '../dto/update-role-status.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { ExportRolesCsvDto } from '../dto/export-roles-csv.dto';

@ApiTags('Roles')
@Controller('roles')
@ApiBearerAuth()
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_CREATE)
  @ApiOperation({ summary: 'Create a new role' })
  @ApiResponse({
    status: 201,
    description: 'Role created successfully',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Role name already exists' })
  async create(
    @Body() createRoleDto: CreateRoleDto,
    @Request() req: any,
  ): Promise<RoleResponseDto> {
    return this.rolesService.create(createRoleDto, req.user);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_LIST)
  @ApiOperation({
    summary: 'Get all roles with filtering and pagination',
    description:
      'Supports filtering by status, name, and search terms. Returns only roles accessible to the current user. Superadmins see all roles. Organizational admins see roles from their organization(s) plus all system base/global roles (admin, instructor, coach, learner).',
  })
  @ApiResponse({
    status: 200,
    description: 'List of roles',
    type: [RoleResponseDto],
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search in name and description',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: Boolean,
    description: 'Filter by status (true = active, false = inactive)',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: 'Filter by role name',
  })
  @ApiQuery({
    name: 'system_roles',
    required: false,
    type: Boolean,
    description:
      'If true, returns only the 4 base system roles (admin, instructor, coach, learner) with their allowed permissions only',
  })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('status') status?: string,
    @Query('name') name?: string,
    @Query('system_roles') systemRoles?: string,
    @Request() req?: any,
  ): Promise<{
    items:
      | RoleResponseDto[]
      | Array<{ persona: string; allowedPermissions: any }>;
    total: number;
  }> {
    return this.rolesService.findAll(
      {
        page: Number(page),
        limit: Number(limit),
        search,
        status: status !== undefined ? status === 'true' : undefined,
        name,
        systemRoles:
          systemRoles !== undefined ? systemRoles === 'true' : undefined,
      },
      req?.user,
    );
  }

  @Get('permission-restrictions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get permission restrictions for a persona or base role',
    description:
      'Returns which permissions are disallowed/allowed for a given persona. Use this to disable permission checkboxes in the frontend.',
  })
  @ApiQuery({
    name: 'persona',
    required: false,
    type: String,
    description: 'Persona name (admin, instructor, coach, learner)',
    example: 'learner',
  })
  @ApiQuery({
    name: 'baseRoleId',
    required: false,
    type: String,
    description: 'Base role ID to get persona from',
    example: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Permission restrictions retrieved successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid persona or baseRoleId' })
  @ApiResponse({ status: 404, description: 'Base role not found' })
  async getPermissionRestrictions(
    @Query('persona') persona?: string,
    @Query('baseRoleId') baseRoleId?: string,
  ) {
    return this.rolesService.getPermissionRestrictions(persona, baseRoleId);
  }

  @Get('system-roles')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get system roles and organization-specific roles',
    description:
      'Returns all system roles (excluding superadmin) and roles specific to the provided organizationId',
  })
  @ApiQuery({
    name: 'organizationId',
    required: true,
    type: String,
    description: 'Organization ID to get roles for',
    example: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'System roles and organization roles retrieved successfully',
    type: [RoleResponseDto],
  })
  async getSystemRolesWithOrganization(
    @Query('organizationId') organizationId: string,
  ): Promise<RoleResponseDto[]> {
    return this.rolesService.getSystemRolesWithOrganization(organizationId);
  }

  @Get('me/roles')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Debug endpoint to get current user roles' })
  async getMyRoles(@Request() req: any): Promise<any> {
    return {
      message: 'Current user roles from JWT token',
      roles: req.user?.roles || [],
      user: req.user,
    };
  }

  @Get(':id/permissions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get all permissions for a role by ID',
    description: 'Returns all permissions assigned to the specified role',
  })
  @ApiResponse({
    status: 200,
    description: 'Role permissions retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this role' })
  async getRolePermissions(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<{
    roleId: string;
    roleName: string;
    permissions: Array<{
      id: string;
      name: string;
      module: string;
      function: string;
      action: string;
    }>;
  }> {
    return this.rolesService.getRolePermissions(id, req.user);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get role by ID' })
  @ApiResponse({
    status: 200,
    description: 'Role details',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this role' })
  async findOne(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<RoleResponseDto> {
    return this.rolesService.findOne(id, req.user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_EDIT)
  @ApiOperation({ summary: 'Update role details' })
  @ApiResponse({
    status: 200,
    description: 'Role updated successfully',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({
    status: 403,
    description: 'Access denied to update this role',
  })
  @ApiResponse({ status: 409, description: 'Role name already exists' })
  async update(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @Request() req: any,
  ): Promise<RoleResponseDto> {
    return this.rolesService.update(id, updateRoleDto, req.user);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_EDIT)
  @ApiOperation({
    summary: 'Toggle role status',
    description: 'Activate or deactivate a role',
  })
  @ApiResponse({
    status: 200,
    description: 'Role status updated successfully',
    type: RoleResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({
    status: 403,
    description: 'Access denied to update this role',
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateRoleStatusDto,
    @Request() req: any,
  ): Promise<RoleResponseDto> {
    return this.rolesService.updateStatus(id, updateStatusDto, req.user);
  }

  @Post('export-csv')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Export roles to CSV',
    description: 'Export roles with their permissions to a CSV file',
  })
  @ApiResponse({ status: 200, description: 'CSV file generated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async exportCsv(
    @Body() exportDto: ExportRolesCsvDto,
    @Res() res: Response,
    @Request() req: any,
  ): Promise<void> {
    const { csvContent, filename } = await this.rolesService.exportRolesCsv(
      exportDto,
      req.user,
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(USER_PERMISSIONS.ROLE_DELETE)
  @ApiOperation({ summary: 'Delete role' })
  @ApiResponse({ status: 200, description: 'Role deleted successfully' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({
    status: 403,
    description: 'Access denied to delete this role',
  })
  async remove(@Param('id') id: string, @Request() req: any): Promise<void> {
    return this.rolesService.remove(id, req.user);
  }

}
