import { Controller, Post, Get, Param, Body, Patch, Delete, UsePipes, ValidationPipe, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RolesService } from '../services/roles.service';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@ApiTags('Roles')
@Controller('roles')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class RolesController {
    constructor(private readonly rolesService: RolesService) { }

    @Post()
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create a new role with module-based permissions' })
    @ApiResponse({ status: 201, description: 'Role created successfully', type: RoleResponseDto })
    @ApiResponse({ status: 400, description: 'Bad request - invalid role data' })
    @ApiResponse({ status: 409, description: 'Conflict - role name already exists' })
    async create(@Body() createRoleDto: CreateRoleDto): Promise<any> {
        return this.rolesService.create(createRoleDto);
    }

    @Get()
    @ApiOperation({ summary: 'Get all roles with their permissions' })
    @ApiResponse({ status: 200, description: 'List of roles', type: [RoleResponseDto] })
    async findAll(): Promise<any> {
        return this.rolesService.findAll();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a role by ID with its permissions' })
    @ApiResponse({ status: 200, description: 'Role found', type: RoleResponseDto })
    @ApiResponse({ status: 404, description: 'Role not found' })
    async findOne(@Param('id') id: string): Promise<any> {
        return this.rolesService.findOne(id);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Update a role and its permissions' })
    @ApiResponse({ status: 200, description: 'Role updated successfully', type: RoleResponseDto })
    @ApiResponse({ status: 404, description: 'Role not found' })
    @ApiResponse({ status: 409, description: 'Conflict - role name already exists' })
    async update(@Param('id') id: string, @Body() dto: UpdateRoleDto): Promise<any> {
        return this.rolesService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.Admin)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Delete a role' })
    @ApiResponse({ status: 200, description: 'Role deleted successfully' })
    @ApiResponse({ status: 404, description: 'Role not found' })
    async remove(@Param('id') id: string): Promise<void> {
        return this.rolesService.remove(id);
    }

    @Get('me/roles')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get current user roles' })
    @ApiResponse({ status: 200, description: 'Current user roles' })
    async getMyRoles(@Req() req: any) {
        return {
            userId: req.user.userId,
            email: req.user.email,
            roles: req.user.roles || []
        };
    }
}
