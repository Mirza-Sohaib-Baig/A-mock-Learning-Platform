import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from '../entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { UpdateRoleStatusDto } from '../dto/update-role-status.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { ExportRolesCsvDto } from '../dto/export-roles-csv.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  async create(createRoleDto: CreateRoleDto): Promise<RoleResponseDto> {
    // Check if role with same name already exists
    const existingRole = await this.roleRepository.findOne({
      where: { name: createRoleDto.name },
    });

    if (existingRole) {
      throw new ConflictException('Role with this name already exists');
    }

    const role = this.roleRepository.create({
      name: createRoleDto.name,
      description: createRoleDto.description,
      status: true, // Default to active
    });

    // Handle permissions
    if (createRoleDto.permissionIds && createRoleDto.permissionIds.length > 0) {
      const permissions = await this.permissionRepository.findByIds(
        createRoleDto.permissionIds,
      );
      role.permissions = permissions;
    } else if (createRoleDto.permissions) {
      const permissions = await this.processModulePermissions(
        createRoleDto.permissions,
      );
      role.permissions = permissions;
    }

    const savedRole = await this.roleRepository.save(role);
    return this.formatRoleResponse(savedRole);
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: boolean;
    name?: string;
  }): Promise<{ items: RoleResponseDto[]; total: number }> {
    const { page = 1, limit = 10, search = '', status, name } = params;
    const skip = (page - 1) * limit;

    const queryBuilder = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.permissions', 'permissions');

    // Apply filters
    if (search) {
      queryBuilder.where(
        'role.name ILIKE :search OR role.description ILIKE :search',
        { search: `%${search}%` },
      );
    }

    if (status !== undefined) {
      queryBuilder.andWhere('role.status = :status', { status });
    }

    if (name) {
      queryBuilder.andWhere('role.name ILIKE :name', { name: `%${name}%` });
    }

    const [roles, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .orderBy('role.createdAt', 'DESC')
      .getManyAndCount();

    const formattedRoles = roles.map((role) => this.formatRoleResponse(role));

    return { items: formattedRoles, total };
  }

  async findOne(id: string): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return this.formatRoleResponse(role);
  }

  async findByName(name: string): Promise<Role | null> {
    const role = await this.roleRepository.findOne({
      where: { name },
    });

    return role;
  }

  async update(
    id: string,
    updateRoleDto: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check if name is being updated and if it conflicts with existing role
    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const existingRole = await this.roleRepository.findOne({
        where: { name: updateRoleDto.name },
      });

      if (existingRole) {
        throw new ConflictException('Role with this name already exists');
      }
    }

    // Update basic fields
    if (updateRoleDto.name) role.name = updateRoleDto.name;
    if (updateRoleDto.description !== undefined)
      role.description = updateRoleDto.description;
    if (updateRoleDto.status !== undefined) role.status = updateRoleDto.status;

    // Handle permissions
    if (updateRoleDto.permissionIds && updateRoleDto.permissionIds.length > 0) {
      const permissions = await this.permissionRepository.findByIds(
        updateRoleDto.permissionIds,
      );
      role.permissions = permissions;
    } else if (updateRoleDto.permissions) {
      const permissions = await this.processModulePermissions(
        updateRoleDto.permissions,
      );
      role.permissions = permissions;
    }

    const updatedRole = await this.roleRepository.save(role);
    return this.formatRoleResponse(updatedRole);
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateRoleStatusDto,
  ): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    role.status = updateStatusDto.status;
    const updatedRole = await this.roleRepository.save(role);

    return this.formatRoleResponse(updatedRole);
  }

  async remove(id: string): Promise<void> {
    // First, check if the role exists
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['users', 'permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check if role is assigned to any users
    if (role.users && role.users.length > 0) {
      throw new ConflictException(
        `Cannot delete role "${role.name}" because it is assigned to ${role.users.length} user(s). Please unassign the role from all users first.`,
      );
    }

    // Remove role-permission relationships first
    if (role.permissions && role.permissions.length > 0) {
      role.permissions = [];
      await this.roleRepository.save(role);
    }

    // Now delete the role
    const result = await this.roleRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
  }

  async exportRolesCsv(
    exportDto: ExportRolesCsvDto,
  ): Promise<{ csvContent: string; filename: string }> {
    let roles: Role[];

    if (exportDto.exportAll === 'all') {
      // Export all roles
      roles = await this.roleRepository.find({
        relations: ['permissions'],
        order: { createdAt: 'DESC' },
      });
    } else if (exportDto.roleIds && exportDto.roleIds.length > 0) {
      // Export specific roles
      roles = await this.roleRepository.find({
        where: { id: In(exportDto.roleIds) },
        relations: ['permissions'],
        order: { createdAt: 'DESC' },
      });
    } else {
      throw new Error(
        'Either exportAll must be "all" or roleIds must be provided',
      );
    }

    const csvContent = this.generateCsvContent(roles);
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `roles_export_${timestamp}.csv`;

    return { csvContent, filename };
  }

  private generateCsvContent(roles: Role[]): string {
    const headers = [
      'Role ID',
      'Role Name',
      'Description',
      'Status',
      'Created At',
      'Updated At',
      'Permissions',
    ];

    const rows = roles.map((role) => {
      const permissions = this.formatPermissionsForCsv(role.permissions);

      return [
        role.id,
        this.escapeCsvValue(role.name),
        this.escapeCsvValue(role.description || ''),
        role.status ? 'Active' : 'Inactive',
        role.createdAt.toISOString(),
        role.updatedAt.toISOString(),
        this.escapeCsvValue(permissions),
      ];
    });

    // Add headers
    const csvRows = [headers, ...rows];

    // Convert to CSV format
    return csvRows
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');
  }

  private formatPermissionsForCsv(permissions: Permission[]): string {
    if (!permissions || permissions.length === 0) {
      return 'No permissions assigned';
    }

    // Group permissions by module and function
    const groupedPermissions = this.groupPermissionsByModule(permissions);

    const permissionStrings: string[] = [];

    Object.entries(groupedPermissions).forEach(([module, functions]) => {
      Object.entries(functions as Record<string, any>).forEach(
        ([functionName, actions]) => {
          const actionList = Object.entries(actions as Record<string, boolean>)
            .filter(([action, hasPermission]) => hasPermission)
            .map(([action]) => action)
            .join(', ');

          if (actionList) {
            permissionStrings.push(`${module}.${functionName}: ${actionList}`);
          }
        },
      );
    });

    return permissionStrings.length > 0
      ? permissionStrings.join('; ')
      : 'No permissions assigned';
  }

  private escapeCsvValue(value: string): string {
    if (!value) return '';

    // Replace double quotes with two double quotes and remove newlines
    return value
      .replace(/"/g, '""')
      .replace(/\n/g, ' ')
      .replace(/\r/g, ' ')
      .trim();
  }

  private async processModulePermissions(
    modulePermissions: any,
  ): Promise<Permission[]> {
    const permissionNames: string[] = [];

    Object.entries(modulePermissions).forEach(
      ([module, functions]: [string, any]) => {
        Object.entries(functions).forEach(
          ([functionName, actions]: [string, any]) => {
            Object.entries(actions).forEach(
              ([action, hasPermission]: [string, boolean]) => {
                if (hasPermission) {
                  permissionNames.push(
                    `${action.toLowerCase()}_${functionName.toLowerCase()}`,
                  );
                }
              },
            );
          },
        );
      },
    );

    if (permissionNames.length === 0) {
      return [];
    }

    return await this.permissionRepository.find({
      where: { name: In(permissionNames) },
    });
  }

  private formatRoleResponse(role: Role): RoleResponseDto {
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status,
      permissions: this.groupPermissionsByModule(role.permissions || []),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  private groupPermissionsByModule(permissions: Permission[]): any {
    const grouped: any = {};

    permissions.forEach((permission) => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = {};
      }

      if (!grouped[permission.module][permission.function]) {
        grouped[permission.module][permission.function] = {
          Create: false,
          View: false,
          Edit: false,
        };
      }

      grouped[permission.module][permission.function][permission.action] = true;
    });

    return grouped;
  }
}
