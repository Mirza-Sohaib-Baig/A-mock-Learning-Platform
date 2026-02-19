import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, IsNull, Not } from 'typeorm';
import { Role } from '../entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { UpdateRoleStatusDto } from '../dto/update-role-status.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { ExportRolesCsvDto } from '../dto/export-roles-csv.dto';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import {
  validatePermissionsForPersona,
  validatePermissionsForBaseRole,
  getPermissionRestrictionsForPersona,
  PERSONA_PERMISSION_SETS,
} from '../../../common/utils/permission-conflicts.util';
import { convertPermissionsToNestedStructure } from '../../../common/utils/permission-name-parser.util';
import { PermissionRestrictionsDto } from '../dto/permission-restrictions.dto';
import { PermissionCacheService } from '../../../common/services/permission-cache.service';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    private readonly permissionCacheService: PermissionCacheService,
  ) {}

  async create(
    createRoleDto: CreateRoleDto,
    currentUser?: any,
  ): Promise<RoleResponseDto> {
    // Determine organizationId from DTO or user context
    let organizationId: string | null = null;

    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (createRoleDto.organizationId !== undefined) {
        // Organization ID provided in DTO
        if (createRoleDto.organizationId === null) {
          // null means global role
          if (!isSuperadmin) {
            throw new ForbiddenException(
              'Only superadmin can create global roles',
            );
          }
          organizationId = null;
        } else {
          // Specific organization ID provided
          if (!isSuperadmin) {
            // Validate that user belongs to this organization
            const organizationIds =
              TenantFilterUtils.getUserOrganizationIds(currentUser);
            if (!organizationIds.includes(createRoleDto.organizationId)) {
              throw new ForbiddenException(
                'You do not have permission to create roles for this organization',
              );
            }
          }
          organizationId = createRoleDto.organizationId;
        }
      } else {
        // No organizationId in DTO, determine from user context
        if (!isSuperadmin) {
          // Non-superadmin users must belong to an organization
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(currentUser);

          if (organizationIds.length === 0) {
            throw new ForbiddenException(
              'You must belong to an organization to create roles',
            );
          }

          // Use the first organization
          organizationId = organizationIds[0];
        }
        // Superadmin can create global roles (organizationId = null)
      }
    } else {
      // No user context, use organizationId from DTO if provided
      organizationId = createRoleDto.organizationId || null;
    }

    // Check if role with same name already exists in the same organization
    const whereCondition: any = { name: createRoleDto.name };
    if (organizationId === null) {
      whereCondition.organizationId = IsNull();
    } else {
      whereCondition.organizationId = organizationId;
    }
    const existingRole = await this.roleRepository.findOne({
      where: whereCondition,
    });

    if (existingRole) {
      throw new ConflictException(
        `Role with this name already exists${organizationId ? ' in your organization' : ''}`,
      );
    }

    // Handle multiple base roles: support both baseRoleIds (array) and baseRoleId (single, for backward compatibility)
    let baseRoleIds: string[] = [];
    if (createRoleDto.baseRoleIds && createRoleDto.baseRoleIds.length > 0) {
      // New format: multiple base roles
      baseRoleIds = createRoleDto.baseRoleIds;
    } else if (createRoleDto.baseRoleId) {
      // Old format: single base role (backward compatibility)
      baseRoleIds = [createRoleDto.baseRoleId];
    }

    // Fetch all base roles
    let baseRoles: Role[] = [];
    let persona: string | null = null;
    if (baseRoleIds.length > 0) {
      baseRoles = await this.roleRepository.find({
        where: { id: In(baseRoleIds) },
      });

      if (baseRoles.length !== baseRoleIds.length) {
        const foundIds = baseRoles.map((r) => r.id);
        const missingIds = baseRoleIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Base role(s) with ID(s) ${missingIds.join(', ')} not found`,
        );
      }

      // Set persona from first base role (if multiple base roles, use first one's persona)
      if (baseRoles.length > 0) {
        persona = baseRoles[0].persona;
      }
    }

    // For backward compatibility, set baseRoleId to first base role if exists
    const firstBaseRoleId = baseRoleIds.length > 0 ? baseRoleIds[0] : null;

    const role = this.roleRepository.create({
      name: createRoleDto.name,
      description: createRoleDto.description,
      status: true, // Default to active
      organizationId: organizationId,
      baseRoleId: firstBaseRoleId, // Keep for backward compatibility
      persona: persona, // Inherit persona from first base role
    });

    // Handle permissions
    let permissions: Permission[] = [];
    if (createRoleDto.permissionIds && createRoleDto.permissionIds.length > 0) {
      permissions = await this.permissionRepository.find({
        where: { id: In(createRoleDto.permissionIds) },
      });
    } else if (
      createRoleDto.permissions !== undefined &&
      createRoleDto.permissions !== null
    ) {
      // Check if permissions object is empty or has any true values
      const isPermissionsObjectEmpty =
        Object.keys(createRoleDto.permissions).length === 0;
      const hasAnyTruePermissions = this.hasAnyTruePermission(
        createRoleDto.permissions,
      );

      if (isPermissionsObjectEmpty) {
        // Empty object means no permissions
        permissions = [];
      } else if (hasAnyTruePermissions) {
        permissions = await this.processModulePermissions(
          createRoleDto.permissions,
        );
      } else {
        // All permissions are false, no permissions to assign
        permissions = [];
      }
    }

    // Validate permissions against persona/base role
    // TEMPORARILY DISABLED - Skip permission conflicts validation for now
    // TODO: Re-enable this validation after fixing permission conflicts logic
    /*
    if (permissions.length > 0) {
      const permissionNames = permissions.map((p) => p.name);
      const validation = validatePermissionsForPersona(
        permissionNames,
        persona,
      );

      if (!validation.isValid) {
        throw new BadRequestException(
          `Permission conflicts detected: ${validation.errors.join('; ')}`,
        );
      }
    }
    */

    role.permissions = permissions;

    const savedRole = await this.roleRepository.save(role);

    // Save multiple base roles in junction table
    if (baseRoleIds.length > 0) {
      // Insert into role_base_roles junction table using TypeORM query builder
      const insertQuery = this.roleRepository.manager
        .createQueryBuilder()
        .insert()
        .into('role_base_roles')
        .values(
          baseRoleIds.map((baseRoleId) => ({
            role_id: savedRole.id,
            base_role_id: baseRoleId,
          })),
        )
        .orIgnore(); // ON CONFLICT DO NOTHING equivalent

      await insertQuery.execute();
    }

    return await this.formatRoleResponse(savedRole);
  }

  async findAll(
    params: {
      search?: string;
      status?: boolean;
      name?: string;
      systemRoles?: boolean;
    },
    currentUser?: any,
  ): Promise<
    | RoleResponseDto[]
    | Array<{ persona: string; allowedPermissions: any }>
  > {
    const {
      search = '',
      status,
      name,
      systemRoles,
    } = params;

    // If system_roles flag is true, return actual role entities with their permissions from database
    if (systemRoles) {
      const basePersonas = ['admin', 'instructor', 'coach', 'learner'];
      const items = await Promise.all(
        basePersonas.map(async (persona) => {
          // Find the actual role entity for this persona with permissions
          const roleEntity = await this.roleRepository.findOne({
            where: { 
              persona: persona,
              organizationId: IsNull(), // Global system roles
            },
            relations: ['permissions'], // Load permissions from database
          });

          if (!roleEntity) {
            return {
              id: null,
              persona,
              allowedPermissions: {},
            };
          }

          // Use database fields directly (module, function, action) instead of parsing permission names
          // Only include permissions that are true (filter out false values)
          const allowedPermissionsNested = this.groupPermissionsByModule(
            roleEntity.permissions || [],
            true, // filterFalse = true to only return permissions that are true
          );

          return {
            id: roleEntity.id, // Role UUID
            persona,
            allowedPermissions: allowedPermissionsNested,
          };
        }),
      );

      return items;
    }

    const queryBuilder = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.permissions', 'permissions');

    // Apply organization filtering based on user type
    if (currentUser) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);

      if (isSuperadmin) {
        // Superadmin sees all roles in the system (no filter)
        // No additional filtering needed
      } else {
        // Organizational admin: see roles from their organization(s) PLUS all system base/global roles
        const organizationIds =
          TenantFilterUtils.getUserOrganizationIds(currentUser);

        if (organizationIds.length > 0) {
          // Show roles that belong to the user's organization(s) OR global system roles
          // Global system roles are: organizationId IS NULL AND isSystemRole = true (excluding superadmin)
          queryBuilder.andWhere(
            '(role.organizationId IN (:...organizationIds) OR (role.organizationId IS NULL AND role.isSystemRole = true))',
            { organizationIds },
          );
          // Always exclude superadmin role
          queryBuilder.andWhere('role.name != :superadminName', {
            superadminName: 'superadmin',
          });
        } else {
          // User has no organizations, only show global system roles (excluding superadmin)
          queryBuilder.andWhere(
            'role.organizationId IS NULL AND role.isSystemRole = true',
          );
          queryBuilder.andWhere('role.name != :superadminName', {
            superadminName: 'superadmin',
          });
        }
      }
    } else {
      // No user context, only show global roles (except superadmin)
      queryBuilder.andWhere('role.organizationId IS NULL');
      queryBuilder.andWhere('role.name != :superadminName', {
        superadminName: 'superadmin',
      });
    }

    // Apply filters
    if (search) {
      queryBuilder.andWhere(
        '(role.name ILIKE :search OR role.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status !== undefined) {
      queryBuilder.andWhere('role.status = :status', { status });
    }

    if (name) {
      queryBuilder.andWhere('role.name ILIKE :name', { name: `%${name}%` });
    }

    const roles = await queryBuilder
      .orderBy('role.createdAt', 'DESC')
      .getMany();

    const formattedRoles = await Promise.all(
      roles.map((role) => this.formatRoleResponse(role)),
    );

    return formattedRoles;
  }

  async findOne(id: string, currentUser?: any): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check organization access and prevent non-superadmin from accessing superadmin role
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (!isSuperadmin) {
        // Non-superadmin users cannot access superadmin role
        if (role.name === 'superadmin') {
          throw new ForbiddenException('You do not have access to this role');
        }

        // Non-superadmin users can only access:
        // 1. Global roles (organizationId = null)
        // 2. Roles from their organization(s)
        if (role.organizationId !== null) {
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(currentUser);

          if (!organizationIds.includes(role.organizationId)) {
            throw new ForbiddenException('You do not have access to this role');
          }
        }
      }
    } else {
      // No user context, only allow global roles (except superadmin)
      if (role.name === 'superadmin' || role.organizationId !== null) {
        throw new ForbiddenException('You do not have access to this role');
      }
    }

    // If role has baseRoleId, fetch base role to get its persona and allowed permissions
    let baseRole: Role | null = null;
    if (role.baseRoleId) {
      baseRole = await this.roleRepository.findOne({
        where: { id: role.baseRoleId },
      });
    }

    return await this.formatRoleResponse(role, false, baseRole);
  }

  async getRolePermissions(
    id: string,
    currentUser?: any,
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
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check organization access and prevent non-superadmin from accessing superadmin role
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (!isSuperadmin) {
        // Non-superadmin users cannot access superadmin role
        if (role.name === 'superadmin') {
          throw new ForbiddenException('You do not have access to this role');
        }

        // Non-superadmin users can only access:
        // 1. Global roles (organizationId = null)
        // 2. Roles from their organization(s)
        if (role.organizationId !== null) {
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(currentUser);

          if (!organizationIds.includes(role.organizationId)) {
            throw new ForbiddenException('You do not have access to this role');
          }
        }
      }
    } else {
      // No user context, only allow global roles (except superadmin)
      if (role.name === 'superadmin' || role.organizationId !== null) {
        throw new ForbiddenException('You do not have access to this role');
      }
    }

    return {
      roleId: role.id,
      roleName: role.name,
      permissions: role.permissions.map((permission) => ({
        id: permission.id,
        name: permission.name,
        module: permission.module,
        function: permission.function,
        action: permission.action,
      })),
    };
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
    currentUser?: any,
  ): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check organization access and prevent non-superadmin from updating superadmin role
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (!isSuperadmin) {
        // Non-superadmin users cannot update superadmin role
        if (role.name === 'superadmin') {
          throw new ForbiddenException(
            'You do not have access to update this role',
          );
        }

        // Non-superadmin users can only update:
        // 1. Global roles (organizationId = null) - only if they're system roles
        // 2. Roles from their organization(s)
        if (role.organizationId !== null) {
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(currentUser);

          if (!organizationIds.includes(role.organizationId)) {
            throw new ForbiddenException(
              'You do not have access to update this role',
            );
          }
        } else if (role.isSystemRole) {
          // Cannot update system roles
          throw new ForbiddenException('You cannot update system roles');
        }
      }
    } else {
      // No user context, cannot update
      throw new ForbiddenException(
        'You do not have access to update this role',
      );
    }

    // Handle organizationId update if provided (do this first so name conflict check uses updated org)
    if (updateRoleDto.organizationId !== undefined) {
      if (currentUser) {
        const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

        if (updateRoleDto.organizationId === null) {
          // null means global role
          if (!isSuperadmin) {
            throw new ForbiddenException(
              'Only superadmin can set roles to global (organizationId = null)',
            );
          }
          role.organizationId = null;
        } else {
          // Specific organization ID provided
          if (!isSuperadmin) {
            // Validate that user belongs to this organization
            const organizationIds =
              TenantFilterUtils.getUserOrganizationIds(currentUser);
            if (!organizationIds.includes(updateRoleDto.organizationId)) {
              throw new ForbiddenException(
                'You do not have permission to assign roles to this organization',
              );
            }
          }
          role.organizationId = updateRoleDto.organizationId;
        }
      } else {
        // No user context, allow the update
        role.organizationId = updateRoleDto.organizationId;
      }
    }

    // Check if name is being updated and if it conflicts with existing role in the same organization
    // Use the updated organizationId if it was changed
    const targetOrganizationId =
      updateRoleDto.organizationId !== undefined
        ? updateRoleDto.organizationId
        : role.organizationId;

    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const whereCondition: any = { name: updateRoleDto.name };
      if (targetOrganizationId === null) {
        whereCondition.organizationId = IsNull();
      } else {
        whereCondition.organizationId = targetOrganizationId;
      }
      const existingRole = await this.roleRepository.findOne({
        where: whereCondition,
      });

      if (existingRole) {
        throw new ConflictException(
          `Role with this name already exists${targetOrganizationId ? ' in your organization' : ''}`,
        );
      }
    }

    // Handle multiple base roles: support both baseRoleIds (array) and baseRoleId (single, for backward compatibility)
    let baseRoleIds: string[] = [];
    if (updateRoleDto.baseRoleIds && updateRoleDto.baseRoleIds.length > 0) {
      // New format: multiple base roles
      baseRoleIds = updateRoleDto.baseRoleIds;
    } else if (updateRoleDto.baseRoleId !== undefined) {
      // Old format: single base role (backward compatibility)
      if (updateRoleDto.baseRoleId) {
        baseRoleIds = [updateRoleDto.baseRoleId];
      } else {
        baseRoleIds = []; // Clear base roles
      }
    }

    // Fetch all base roles and update persona
    let persona: string | null = role.persona;
    let baseRoles: Role[] = [];
    if (baseRoleIds.length > 0) {
      baseRoles = await this.roleRepository.find({
        where: { id: In(baseRoleIds) },
      });

      if (baseRoles.length !== baseRoleIds.length) {
        const foundIds = baseRoles.map((r) => r.id);
        const missingIds = baseRoleIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(
          `Base role(s) with ID(s) ${missingIds.join(', ')} not found`,
        );
      }

      // Set persona from first base role (if multiple base roles, use first one's persona)
      if (baseRoles.length > 0) {
        persona = baseRoles[0].persona;
        role.persona = persona;
      }
    } else if (updateRoleDto.baseRoleId !== undefined || updateRoleDto.baseRoleIds !== undefined) {
      // Explicitly clearing base roles
      persona = role.persona; // Keep existing persona if base roles are cleared
    }

    // For backward compatibility, set baseRoleId to first base role if exists
    const firstBaseRoleId = baseRoleIds.length > 0 ? baseRoleIds[0] : null;
    role.baseRoleId = firstBaseRoleId;

    // Update basic fields
    if (updateRoleDto.name) role.name = updateRoleDto.name;
    if (updateRoleDto.description !== undefined)
      role.description = updateRoleDto.description;
    if (updateRoleDto.status !== undefined) role.status = updateRoleDto.status;

    // Handle permissions
    let permissions: Permission[] = [];
    if (updateRoleDto.permissionIds && updateRoleDto.permissionIds.length > 0) {
      // If permissionIds are provided, use them directly
      permissions = await this.permissionRepository.find({
        where: { id: In(updateRoleDto.permissionIds) },
      });
    } else if (
      updateRoleDto.permissions !== undefined &&
      updateRoleDto.permissions !== null
    ) {
      // Check if permissions object is empty or has any true values
      const isPermissionsObjectEmpty =
        Object.keys(updateRoleDto.permissions).length === 0;
      const hasAnyTruePermissions = this.hasAnyTruePermission(
        updateRoleDto.permissions,
      );

      if (isPermissionsObjectEmpty) {
        // Empty object means clear all permissions
        permissions = [];
      } else if (hasAnyTruePermissions) {
        // Process permissions with true values - replace all existing permissions
        // Only permissions that are true in payload will be saved, all others will be removed
        permissions = await this.processModulePermissions(
          updateRoleDto.permissions,
        );
        
        // Log for debugging - show what we're processing
        console.log(
          `📝 Processing permissions for role update: Found ${permissions.length} permissions with true values`,
        );
        console.log(
          `📝 Permission names to save: ${permissions.map((p) => p.name).join(', ')}`,
        );
        console.log(
          `📝 Payload permissions object:`,
          JSON.stringify(updateRoleDto.permissions, null, 2),
        );
        
        // Ensure we only save exactly what came from payload as true
        // Clear any existing permissions first by explicitly setting the array
        if (permissions.length === 0) {
          console.warn(
            `⚠️  No permissions found to save - all permissions will be removed`,
          );
        }
      } else {
        // All permissions are false, explicitly clear
        permissions = [];
      }
    } else {
      // If no permissions provided in update, keep existing permissions
      permissions = role.permissions || [];
    }

    // Validate permissions against persona/base role
    // TEMPORARILY DISABLED - Skip permission conflicts validation for now
    // TODO: Re-enable this validation after fixing permission conflicts logic
    /*
    // Allow additional permissions beyond base role restrictions if explicitly set
    if (permissions.length > 0) {
      const permissionNames = permissions.map((p) => p.name);
      
      // Only validate for disallowed permissions (system permissions, conflicts)
      // Don't restrict based on persona allowed list - allow additional permissions
      const validation = validatePermissionsForPersona(
        permissionNames,
        persona,
      );

      // Only throw error for actual conflicts (disallowed permissions), not for additional allowed permissions
      if (!validation.isValid) {
        // Check if errors are about disallowed permissions or just additional permissions
        const hasDisallowedErrors = validation.errors.some((error) =>
          error.toLowerCase().includes('disallowed') ||
          error.toLowerCase().includes('not allowed') ||
          error.toLowerCase().includes('conflict'),
        );
        
        if (hasDisallowedErrors) {
          throw new BadRequestException(
            `Permission conflicts detected: ${validation.errors.join('; ')}`,
          );
        }
        // If errors are just about additional permissions, allow them
        console.log(
          `ℹ️  Allowing additional permissions beyond base role: ${validation.errors.join('; ')}`,
        );
      }
    }
    */

    // Explicitly set only the permissions from payload (that are true)
    // Create a fresh array to ensure TypeORM recognizes this as a replacement
    role.permissions = permissions;

    // Log before saving
    const existingPermissionCount = role.permissions?.length || 0;
    console.log(
      `📊 Existing role had ${existingPermissionCount} permissions before update`,
    );
    console.log(
      `💾 Saving role with ${permissions.length} permissions:`,
      permissions.map((p) => p.name).join(', '),
    );

    // Save the role - TypeORM will replace the permissions relationship
    const updatedRole = await this.roleRepository.save(role);
    
    // Update role_base_roles junction table if baseRoleIds were provided
    if (updateRoleDto.baseRoleIds !== undefined || updateRoleDto.baseRoleId !== undefined) {
      // Delete existing entries for this role
      await this.roleRepository.manager.query(
        `DELETE FROM "role_base_roles" WHERE "role_id" = $1`,
        [updatedRole.id],
      );

      // Insert new entries if baseRoleIds exist
      if (baseRoleIds.length > 0) {
        const insertQuery = this.roleRepository.manager
          .createQueryBuilder()
          .insert()
          .into('role_base_roles')
          .values(
            baseRoleIds.map((baseRoleId) => ({
              role_id: updatedRole.id,
              base_role_id: baseRoleId,
            })),
          )
          .orIgnore(); // ON CONFLICT DO NOTHING equivalent

        await insertQuery.execute();
      }
    }
    
    // Reload with permissions to verify what was actually saved
    const savedRole = await this.roleRepository.findOne({
      where: { id: updatedRole.id },
      relations: ['permissions'],
    });
    
    const savedPermissionNames = savedRole?.permissions?.map((p) => p.name) || [];
    console.log(
      `✅ Role saved with ${savedPermissionNames.length} permissions:`,
      savedPermissionNames.join(', ') || 'none',
    );
    
    // Verify that only the permissions we intended to save are present
    const expectedPermissionNames = permissions.map((p) => p.name);
    const unexpectedPermissions = savedPermissionNames.filter(
      (name) => !expectedPermissionNames.includes(name),
    );
    const missingPermissions = expectedPermissionNames.filter(
      (name) => !savedPermissionNames.includes(name),
    );
    
    if (unexpectedPermissions.length > 0) {
      console.warn(
        `⚠️  Unexpected permissions found in saved role: ${unexpectedPermissions.join(', ')}`,
      );
    }
    if (missingPermissions.length > 0) {
      console.warn(
        `⚠️  Expected permissions missing from saved role: ${missingPermissions.join(', ')}`,
      );
    }

    // Invalidate permission cache for all users with this role
    // This ensures users get updated permissions immediately after role update
    await this.permissionCacheService.invalidateRoleUsers(id);

    // Fetch base role if it exists for merging permissions
    let baseRole: Role | null = null;
    if (updatedRole.baseRoleId) {
      baseRole = await this.roleRepository.findOne({
        where: { id: updatedRole.baseRoleId },
      });
    }

    return await this.formatRoleResponse(updatedRole, false, baseRole);
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateRoleStatusDto,
    currentUser?: any,
  ): Promise<RoleResponseDto> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Check organization access and prevent non-superadmin from updating superadmin role
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (!isSuperadmin) {
        // Non-superadmin users cannot update superadmin role
        if (role.name === 'superadmin') {
          throw new ForbiddenException(
            'You do not have access to update this role',
          );
        }

        // Non-superadmin users can only update:
        // 1. Global roles (organizationId = null) - only if they're not system roles
        // 2. Roles from their organization(s)
        if (role.organizationId !== null) {
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(currentUser);

          if (!organizationIds.includes(role.organizationId)) {
            throw new ForbiddenException(
              'You do not have access to update this role',
            );
          }
        } else if (role.isSystemRole) {
          // Cannot update system roles
          throw new ForbiddenException('You cannot update system roles');
        }
      }
    } else {
      // No user context, cannot update
      throw new ForbiddenException(
        'You do not have access to update this role',
      );
    }

    // Check if role is being deactivated and has active users
    if (updateStatusDto.status === false) {
      const activeUsersCount = await this.roleRepository.manager
        .createQueryBuilder()
        .select('COUNT(DISTINCT user.user_id)', 'count')
        .from('lms_user', 'user')
        .innerJoin('user_roles', 'ur', 'ur.user_id = user.user_id')
        .where('ur.role_id = :roleId', { roleId: id })
        .andWhere('user.status = :activeStatus', { activeStatus: 1 })
        .getRawOne();

      const count = parseInt(activeUsersCount?.count || '0', 10);
      if (count > 0) {
        throw new ConflictException(
          `Cannot deactivate role "${role.name}" because it is assigned to ${count} active user(s). Please unassign the role from all active users first.`,
        );
      }
    }

    role.status = updateStatusDto.status;
    const updatedRole = await this.roleRepository.save(role);

    // Fetch base role if it exists for merging permissions
    let baseRole: Role | null = null;
    if (updatedRole.baseRoleId) {
      baseRole = await this.roleRepository.findOne({
        where: { id: updatedRole.baseRoleId },
      });
    }

    return await this.formatRoleResponse(updatedRole, false, baseRole);
  }

  async remove(id: string, currentUser?: any): Promise<void> {
    // First, check if the role exists
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['users', 'permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // System roles CANNOT be deleted by anyone, at any cost
    // This includes both global system roles (organizationId = null) and organization-scoped system roles
    if (role.isSystemRole) {
      throw new ForbiddenException(
        'System roles cannot be deleted. This role is protected and required for system functionality.',
      );
    }

    // Check organization access for non-system roles
    if (!currentUser) {
      // No user context, cannot delete
      throw new ForbiddenException(
        'You do not have access to delete this role',
      );
    }

    const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

    if (isSuperadmin) {
      // Superadmin can delete any non-system role
      // (System roles are already blocked above)
    } else {
      // Non-superadmin users can only delete roles from their organization(s)
      if (role.organizationId === null) {
        throw new ForbiddenException(
          'You cannot delete global roles. Only organization-scoped roles from your organization can be deleted.',
        );
      }

      const organizationIds =
        TenantFilterUtils.getUserOrganizationIds(currentUser);

      if (!organizationIds.includes(role.organizationId)) {
        throw new ForbiddenException(
          'You do not have access to delete this role. You can only delete roles from your organization.',
        );
      }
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
    currentUser?: any,
  ): Promise<{ csvContent: string; filename: string }> {
    let roles: Role[];

    // Build query with organization filtering
    const queryBuilder = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.permissions', 'permissions');

    // Apply organization filtering
    if (currentUser) {
      const isSuperadmin = UserFilterUtils.isSuperadmin(currentUser);

      if (!isSuperadmin) {
        const organizationIds =
          TenantFilterUtils.getUserOrganizationIds(currentUser);

        if (organizationIds.length > 0) {
          queryBuilder.andWhere(
            '(role.organizationId IS NULL OR role.organizationId IN (:...organizationIds))',
            { organizationIds },
          );
        } else {
          queryBuilder.andWhere('role.organizationId IS NULL');
        }
      }
    } else {
      queryBuilder.andWhere('role.organizationId IS NULL');
    }

    if (exportDto.exportAll === 'all') {
      // Export all accessible roles
      roles = await queryBuilder.orderBy('role.createdAt', 'DESC').getMany();
    } else if (exportDto.roleIds && exportDto.roleIds.length > 0) {
      // Export specific roles (with organization filtering)
      queryBuilder.andWhere('role.id IN (:...roleIds)', {
        roleIds: exportDto.roleIds,
      });
      roles = await queryBuilder.orderBy('role.createdAt', 'DESC').getMany();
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

  /**
   * Check if permissions object has any true values
   */
  private hasAnyTruePermission(permissions: any): boolean {
    if (!permissions || typeof permissions !== 'object') {
      return false;
    }

    for (const module of Object.values(permissions)) {
      if (typeof module !== 'object' || module === null) continue;

      for (const functionObj of Object.values(module)) {
        if (typeof functionObj !== 'object' || functionObj === null) continue;

        for (const value of Object.values(functionObj)) {
          if (value === true) {
            return true;
          }
        }
      }
    }

    return false;
  }

  private async processModulePermissions(
    modulePermissions: any,
  ): Promise<Permission[]> {
    const permissionNames: string[] = [];

    // Reverse mapping from frontend format (e.g., "Roles") to database format (e.g., "role")
    const functionToDbName: Record<string, string> = {
      Roles: 'role',
      Quizzes: 'quiz',
      Assignments: 'assignment',
      Resources: 'resource',
      Courses: 'course',
      Exams: 'exam',
      QuestionLibrary: 'question',
      Information: 'learner',
      Progress: 'progress',
      Coaching: 'coaching',
      Organization: 'organization',
      Settings: 'settings',
      AI: 'ai',
      Admin: 'admin',
      Instructor: 'instructor',
      Coach: 'coach',
      Learner: 'learner',
      Superadmin: 'superadmin',
      Account: 'account',
      Profile: 'profile',
      Content: 'content',
      Assessment: 'assessment',
      Assessments: 'assessment',
      Grading: 'grading',
      Pricing: 'pricing',
      Practicum: 'practicum',
      CaseManagement: 'case',
      Events: 'events',
      Reports: 'reports',
      RRI: 'rri',
    };

    // Map frontend/display module names to DB permission name format (e.g. "My Learner" -> "myLearner")
    const moduleToDbName: Record<string, string> = {
      'My Learner': 'myLearner',
      'my learner': 'myLearner',
    };

    // Process all modules and extract permissions where value is true
    Object.entries(modulePermissions).forEach(
      ([module, functions]: [string, any]) => {
        if (!functions || typeof functions !== 'object') {
          return;
        }

        const moduleLower = module.toLowerCase();
        // Use DB module name for permission lookup (e.g. "My Learner" -> "myLearner")
        const moduleDbPart = moduleToDbName[module] ?? moduleToDbName[moduleLower] ?? moduleLower;

        Object.entries(functions).forEach(
          ([functionName, actions]: [string, any]) => {
            if (!actions || typeof actions !== 'object') {
              return;
            }

            // Map function name from frontend format to database format
            const functionDbName =
              functionToDbName[functionName] || functionName.toLowerCase();

            Object.entries(actions).forEach(
              ([action, hasPermission]: [string, any]) => {
                // Only process if permission is explicitly true
                if (hasPermission === true) {
                  let actionLower = action.toLowerCase();
                  // Map edit to update for consistency
                  if (actionLower === 'edit') {
                    actionLower = 'update';
                  }

                  // Handle special cases
                  if (moduleLower === 'dashboard') {
                    // Dashboard permissions: dashboard.{function}.view
                    permissionNames.push(
                      `dashboard.${functionDbName}.${actionLower}`,
                    );
                  } else if (moduleLower === 'system') {
                    // System permissions
                    if (functionDbName === 'superadmin') {
                      permissionNames.push('system.superadmin');
                    } else {
                      permissionNames.push(
                        `system.${functionDbName}.${actionLower}`,
                      );
                    }
                  } else if (moduleLower === 'users' || moduleLower === 'user') {
                    // Users module: users.{function}.{action}
                    // Handle Account, Roles, Profile sub-modules
                    permissionNames.push(`users.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'courses' || moduleLower === 'course') {
                    // Courses module: courses.{function}.{action}
                    // Handle Course, Content sub-modules
                    permissionNames.push(`courses.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'assessments' || moduleLower === 'assessment') {
                    // Assessments module: assessments.{function}.{action}
                    // Handle Assessment, Assignment, RRI sub-modules
                    if (functionDbName === 'rri') {
                      permissionNames.push(`assessments.rri.${actionLower}`);
                    } else {
                      permissionNames.push(`assessments.${functionDbName}.${actionLower}`);
                    }
                  } else if (moduleLower === 'cases' || moduleLower === 'case') {
                    // Cases module: cases.{function}.{action}
                    // Handle Case, Learners, Coaches sub-modules
                    permissionNames.push(`cases.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'events' || moduleLower === 'event') {
                    // Events module: events.event.{action}
                    permissionNames.push(`events.event.${actionLower}`);
                  } else if (moduleLower === 'resources' || moduleLower === 'resource') {
                    // Resources module: resources.resource.{action}
                    permissionNames.push(`resources.resource.${actionLower}`);
                  } else if (moduleLower === 'reports' || moduleLower === 'report') {
                    // Reports module: reports.report.{action}
                    permissionNames.push(`reports.report.${actionLower}`);
                  } else if (
                    // 2-part format: module.action (when function matches module concept)
                    (moduleLower === 'organizations' &&
                      functionDbName === 'organization')
                  ) {
                    permissionNames.push(`organizations.${functionDbName}.${actionLower}`);
                  } else if (moduleDbPart === 'myLearner') {
                    // My Learner module: myLearner.learner.{action}
                    permissionNames.push(`myLearner.${functionDbName}.${actionLower}`);
                  } else {
                    // Standard 3-part format: module.function.action
                    permissionNames.push(
                      `${moduleDbPart}.${functionDbName}.${actionLower}`,
                    );
                  }
                }
              },
            );
          },
        );
      },
    );

    if (permissionNames.length === 0) {
      console.log('⚠️  No permissions with true values found in payload');
      return [];
    }

    // Remove duplicates (in case we added both formats for User.Roles)
    const uniquePermissionNames = Array.from(new Set(permissionNames));

    console.log(
      `📋 Extracted ${uniquePermissionNames.length} unique permission names from payload:`,
      uniquePermissionNames,
    );

    // Try to find permissions with exact match first
    let foundPermissions = await this.permissionRepository.find({
      where: { name: In(uniquePermissionNames) },
    });

    const foundNames = foundPermissions.map((p) => p.name);
    const missingNames = uniquePermissionNames.filter(
      (name) => !foundNames.includes(name),
    );

    // If some permissions are missing, try alternative formats
    if (missingNames.length > 0) {
      console.warn(
        `⚠️  Some permissions not found with exact match: ${missingNames.join(', ')}`,
      );
      
      // Try alternative formats for missing permissions
      const alternativeNames: string[] = [];
      missingNames.forEach((name) => {
        // Try plural/singular variations
        if (name.includes('.role.')) {
          alternativeNames.push(name.replace('.role.', '.roles.'));
        }
        if (name.includes('.roles.')) {
          alternativeNames.push(name.replace('.roles.', '.role.'));
        }
        // My Learner: "my learner.learner.x" -> "myLearner.learner.x"
        if (name.startsWith('my learner.')) {
          alternativeNames.push(name.replace(/^my learner\./, 'myLearner.'));
        }
        // Note: list/view alternative logic removed - list permissions are deprecated
      });

      if (alternativeNames.length > 0) {
        console.log(
          `🔄 Trying alternative permission names: ${alternativeNames.join(', ')}`,
        );
        const altPermissions = await this.permissionRepository.find({
          where: { name: In(alternativeNames) },
        });
        
        // Add alternative permissions that match the original intent
        altPermissions.forEach((altPerm) => {
          // Check if this alternative permission matches any of our missing ones
          const matchingOriginal = missingNames.find((missing) => {
            // Check if alternative matches the original pattern
            return (
              altPerm.name.replace('.roles.', '.role.') === missing ||
              altPerm.name.replace('.role.', '.roles.') === missing ||
              (missing.startsWith('my learner.') && altPerm.name === missing.replace(/^my learner\./, 'myLearner.'))
            );
          });
          
          if (matchingOriginal && !foundPermissions.find((p) => p.id === altPerm.id)) {
            console.log(
              `✅ Found alternative permission: ${altPerm.name} (for ${matchingOriginal})`,
            );
            foundPermissions.push(altPerm);
          }
        });
      }
    }

    // Final check - log what we found
    const finalFoundNames = foundPermissions.map((p) => p.name);
    const stillMissing = uniquePermissionNames.filter(
      (name) => !finalFoundNames.includes(name),
    );

    if (stillMissing.length > 0) {
      console.warn(
        `⚠️  Still missing ${stillMissing.length} permissions after alternatives: ${stillMissing.join(', ')}`,
      );
    }

    console.log(
      `✅ Final result: Found ${foundPermissions.length} out of ${uniquePermissionNames.length} requested permissions`,
    );
    console.log(
      `✅ Saved permissions: ${finalFoundNames.join(', ')}`,
    );

    return foundPermissions;
  }

  /**
   * Extract permission names that are explicitly false in the payload
   * This helps identify which permissions should be removed
   */
  private extractFalsePermissions(modulePermissions: any): string[] {
    const permissionNames: string[] = [];

    // Reverse mapping from frontend format (e.g., "Roles") to database format (e.g., "role")
    const functionToDbName: Record<string, string> = {
      Roles: 'role',
      Quizzes: 'quiz',
      Assignments: 'assignment',
      Resources: 'resource',
      Courses: 'course',
      Exams: 'exam',
      QuestionLibrary: 'question',
      Information: 'learner',
      Progress: 'progress',
      Coaching: 'coaching',
      Organization: 'organization',
      Settings: 'settings',
      AI: 'ai',
      Admin: 'admin',
      Instructor: 'instructor',
      Coach: 'coach',
      Learner: 'learner',
      Superadmin: 'superadmin',
      Account: 'account',
      Profile: 'profile',
      Content: 'content',
      Assessment: 'assessment',
      Assessments: 'assessment',
      Grading: 'grading',
      Pricing: 'pricing',
      Practicum: 'practicum',
      CaseManagement: 'case',
      Events: 'events',
      Reports: 'reports',
      RRI: 'rri',
    };

    // Map frontend/display module names to DB permission name format (e.g. "My Learner" -> "myLearner")
    const moduleToDbName: Record<string, string> = {
      'My Learner': 'myLearner',
      'my learner': 'myLearner',
    };

    // Process all modules and extract permissions where value is explicitly false
    Object.entries(modulePermissions).forEach(
      ([module, functions]: [string, any]) => {
        if (!functions || typeof functions !== 'object') {
          return;
        }

        const moduleLower = module.toLowerCase();
        const moduleDbPart = moduleToDbName[module] ?? moduleToDbName[moduleLower] ?? moduleLower;

        Object.entries(functions).forEach(
          ([functionName, actions]: [string, any]) => {
            if (!actions || typeof actions !== 'object') {
              return;
            }

            // Map function name from frontend format to database format
            const functionDbName =
              functionToDbName[functionName] || functionName.toLowerCase();

            Object.entries(actions).forEach(
              ([action, hasPermission]: [string, any]) => {
                // Only process if permission is explicitly false
                if (hasPermission === false) {
                  let actionLower = action.toLowerCase();
                  // Map edit to update for consistency
                  if (actionLower === 'edit') {
                    actionLower = 'update';
                  }

                  // Handle special cases (same logic as processModulePermissions)
                  if (moduleLower === 'dashboard') {
                    permissionNames.push(
                      `dashboard.${functionDbName}.${actionLower}`,
                    );
                  } else if (moduleLower === 'system') {
                    if (functionDbName === 'superadmin') {
                      permissionNames.push('system.superadmin');
                    } else {
                      permissionNames.push(
                        `system.${functionDbName}.${actionLower}`,
                      );
                    }
                  } else if (moduleLower === 'users' || moduleLower === 'user') {
                    // Users module: users.{function}.{action}
                    permissionNames.push(`users.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'courses' || moduleLower === 'course') {
                    // Courses module: courses.{function}.{action}
                    permissionNames.push(`courses.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'assessments' || moduleLower === 'assessment') {
                    // Assessments module: assessments.{function}.{action}
                    if (functionDbName === 'rri') {
                      permissionNames.push(`assessments.rri.${actionLower}`);
                    } else {
                      permissionNames.push(`assessments.${functionDbName}.${actionLower}`);
                    }
                  } else if (moduleLower === 'cases' || moduleLower === 'case') {
                    // Cases module: cases.{function}.{action}
                    permissionNames.push(`cases.${functionDbName}.${actionLower}`);
                  } else if (moduleLower === 'events' || moduleLower === 'event') {
                    // Events module: events.event.{action}
                    permissionNames.push(`events.event.${actionLower}`);
                  } else if (moduleLower === 'resources' || moduleLower === 'resource') {
                    // Resources module: resources.resource.{action}
                    permissionNames.push(`resources.resource.${actionLower}`);
                  } else if (moduleLower === 'reports' || moduleLower === 'report') {
                    // Reports module: reports.report.{action}
                    permissionNames.push(`reports.report.${actionLower}`);
                  } else if (
                    (moduleLower === 'organizations' &&
                      functionDbName === 'organization')
                  ) {
                    permissionNames.push(`organizations.${functionDbName}.${actionLower}`);
                  } else if (moduleDbPart === 'myLearner') {
                    permissionNames.push(`myLearner.${functionDbName}.${actionLower}`);
                  } else {
                    // Standard 3-part format: module.function.action
                    permissionNames.push(
                      `${moduleDbPart}.${functionDbName}.${actionLower}`,
                    );
                  }
                }
              },
            );
          },
        );
      },
    );

    // Remove duplicates
    return Array.from(new Set(permissionNames));
  }

  async formatRoleResponse(
    role: Role,
    filterByPersona: boolean = false,
    baseRole: Role | null = null,
  ): Promise<RoleResponseDto> {
    // Get organization name if organizationId exists
    let organizationName: string | null = null;
    if (role.organizationId) {
      const orgResult = await this.roleRepository.manager
        .createQueryBuilder()
        .select('org.name', 'name')
        .from('organization', 'org')
        .where('org.organization_id = :orgId', { orgId: role.organizationId })
        .getRawOne();
      organizationName = orgResult?.name || null;
    }

    // Filter permissions to only include allowed ones for the persona
    let permissions = role.permissions || [];
    
    // Calculate permission count before filtering (actual assigned permissions)
    const permissionCount = permissions.length;
    
    if (filterByPersona && role.persona) {
      const personaConfig =
        PERSONA_PERMISSION_SETS[
          role.persona as keyof typeof PERSONA_PERMISSION_SETS
        ];
      if (personaConfig) {
        // Create a mutable copy of the readonly array
        const allowedPermissionNames = [...personaConfig.allowed] as string[];
        permissions = permissions.filter((permission) => {
          // Check if permission name is in the allowed list
          return allowedPermissionNames.includes(permission.name);
        });
      }
    }

    // Get current role's permissions in nested structure
    const currentRolePermissions = this.groupPermissionsByModule(permissions);

    // Only return assigned permissions, don't merge with base role allowed permissions
    // This ensures only permissions actually assigned to the role are returned
    const mergedPermissions = currentRolePermissions;

    // Fetch base role IDs from junction table
    const baseRoleIdsResult = await this.roleRepository.manager.query(
      `
      SELECT "base_role_id" 
      FROM "role_base_roles" 
      WHERE "role_id" = $1
      ORDER BY "created_at" ASC
    `,
      [role.id],
    );
    const baseRoleIds =
      baseRoleIdsResult.length > 0
        ? baseRoleIdsResult.map((row: any) => row.base_role_id)
        : role.baseRoleId
          ? [role.baseRoleId]
          : [];

    return {
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status,
      permissions: mergedPermissions,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      baseRoleId: role.baseRoleId ?? null, // Explicitly ensure baseRoleId is included, even if null (for backward compatibility)
      baseRoleIds: baseRoleIds.length > 0 ? baseRoleIds : undefined, // Multiple base roles
      organizationId: role.organizationId,
      organizationName: organizationName,
      isSystemRole: role.isSystemRole,
      permissionCount: permissionCount,
    };
  }

  /**
   * Merge current role's permissions with base role's allowed permissions
   * Shows true for permissions assigned to current role, false for permissions allowed in base role but not assigned
   */
  private mergePermissionsWithBaseRole(
    currentPermissions: {
      [moduleName: string]: {
        [functionName: string]: {
          [action: string]: boolean;
        };
      };
    },
    baseRoleAllowedPermissions: {
      [moduleName: string]: {
        [functionName: string]: {
          [action: string]: boolean;
        };
      };
    },
  ): {
    [moduleName: string]: {
      [functionName: string]: {
        [action: string]: boolean;
      };
    };
  } {
    const merged: {
      [moduleName: string]: {
        [functionName: string]: {
          [action: string]: boolean;
        };
      };
    } = {};

    // Start with base role's allowed permissions structure (all set to false)
    Object.keys(baseRoleAllowedPermissions).forEach((module) => {
      merged[module] = {};
      Object.keys(baseRoleAllowedPermissions[module]).forEach((func) => {
        merged[module][func] = {};
        Object.keys(baseRoleAllowedPermissions[module][func]).forEach(
          (action) => {
            merged[module][func][action] = false;
          },
        );
      });
    });

    // Override with current role's permissions (set to true where assigned)
    Object.keys(currentPermissions).forEach((module) => {
      if (!merged[module]) {
        merged[module] = {};
      }
      Object.keys(currentPermissions[module]).forEach((func) => {
        if (!merged[module][func]) {
          merged[module][func] = {};
        }
        Object.keys(currentPermissions[module][func]).forEach((action) => {
          // Only set to true if it's in the base role's allowed permissions
          if (baseRoleAllowedPermissions[module]?.[func]?.[action] === true) {
            merged[module][func][action] = true;
          }
        });
      });
    });

    return merged;
  }

  private groupPermissionsByModule(permissions: Permission[], filterFalse: boolean = false): any {
    const grouped: any = {};

    permissions.forEach((permission) => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = {};
      }

      if (!grouped[permission.module][permission.function]) {
        if (filterFalse) {
          // Only initialize empty object, don't pre-populate with false values
          grouped[permission.module][permission.function] = {};
        } else {
          // Pre-populate with all possible actions as false
          grouped[permission.module][permission.function] = {
            Create: false,
            View: false,
            Update: false,
            Delete: false,
            List: false,
            Take: false,
            Submit: false,
            Grade: false,
            Enroll: false,
            Publish: false,
            Register: false,
            Assign: false,
          };
        }
      }

      // Map Edit action to Update for consistency
      const actionName = permission.action === 'Edit' ? 'Update' : permission.action;
      grouped[permission.module][permission.function][actionName] = true;
    });

    // If filterFalse is true, clean up empty objects and only return true permissions
    if (filterFalse) {
      const cleaned: any = {};
      Object.keys(grouped).forEach((module) => {
        const moduleObj: any = {};
        Object.keys(grouped[module]).forEach((func) => {
          const funcObj = grouped[module][func];
          // Filter to only include actions that are true
          const filteredFunc: any = {};
          Object.keys(funcObj).forEach((action) => {
            if (funcObj[action] === true) {
              filteredFunc[action] = true;
            }
          });
          // Only include function if it has at least one true permission
          if (Object.keys(filteredFunc).length > 0) {
            moduleObj[func] = filteredFunc;
          }
        });
        // Only include module if it has at least one function
        if (Object.keys(moduleObj).length > 0) {
          cleaned[module] = moduleObj;
        }
      });
      return cleaned;
    }

    return grouped;
  }

  /**
   * Get permission restrictions for a persona or base role
   * Returns which permissions should be disallowed in the frontend
   */
  async getPermissionRestrictions(
    persona?: string,
    baseRoleId?: string,
  ): Promise<PermissionRestrictionsDto> {
    let targetPersona: string | null = null;

    if (baseRoleId) {
      // Fetch base role to get persona
      const baseRole = await this.roleRepository.findOne({
        where: { id: baseRoleId },
      });
      if (!baseRole) {
        throw new NotFoundException(
          `Base role with ID ${baseRoleId} not found`,
        );
      }
      targetPersona = baseRole.persona;
    } else if (persona) {
      targetPersona = persona;
    } else {
      throw new BadRequestException(
        'Either persona or baseRoleId must be provided',
      );
    }

    // Validate persona
    const validPersonas = [
      'admin',
      'instructor',
      'coach',
      'learner',
      'superadmin',
    ];
    if (targetPersona && !validPersonas.includes(targetPersona)) {
      throw new BadRequestException(
        `Invalid persona: ${targetPersona}. Valid personas are: ${validPersonas.join(', ')}`,
      );
    }

    const restrictions = getPermissionRestrictionsForPersona(targetPersona);

    // Convert flat permission arrays to nested structure
    const allowedPermissionsNested = convertPermissionsToNestedStructure(
      restrictions.allowedPermissions,
    );

    return {
      persona: restrictions.persona,
      allowedPermissions: allowedPermissionsNested,
    };
  }

  /**
   * Get system roles (excluding superadmin) and organization-specific roles
   * @param organizationId - Organization ID to get roles for
   * @returns Array of system roles and organization-specific roles
   */
  async getSystemRolesWithOrganization(
    organizationId: string,
  ): Promise<RoleResponseDto[]> {
    // Base personas that are considered system roles
    const systemPersonas = ['admin', 'instructor', 'coach', 'learner'];

    // Get system roles using query builder for better control
    const systemRolesQuery = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.permissions', 'permissions')
      .where('role.organizationId IS NULL') // Global system roles
      .andWhere('role.name != :superadminName', { superadminName: 'superadmin' }) // Exclude superadmin
      .andWhere(
        '(role.isSystemRole = :isSystemRole OR role.persona IN (:...personas))',
        {
          isSystemRole: true,
          personas: systemPersonas,
        },
      );

    const systemRoles = await systemRolesQuery.getMany();

    // Get organization-specific roles
    const orgRoles = await this.roleRepository.find({
      where: {
        organizationId: organizationId,
      },
      relations: ['permissions'],
    });

    // Combine system roles and organization roles, removing duplicates
    const allRoles = [...systemRoles, ...orgRoles];
    const uniqueRoles = Array.from(
      new Map(allRoles.map((role) => [role.id, role])).values(),
    );

    // Format all roles
    const formattedRoles = await Promise.all(
      uniqueRoles.map(async (role) => {
        // Fetch base role if baseRoleId exists
        let baseRole: Role | null = null;
        if (role.baseRoleId) {
          baseRole = await this.roleRepository.findOne({
            where: { id: role.baseRoleId },
          });
        }
        return this.formatRoleResponse(role, false, baseRole);
      }),
    );

    return formattedRoles;
  }
}


