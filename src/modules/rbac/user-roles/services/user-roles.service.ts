import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Role } from '../../../roles/entities/role.entity';
import { PermissionCacheService } from '../../../../common/services/permission-cache.service';
import { AuditLogService } from '../../audit-log/services/audit-log.service';

export interface AssignRoleDto {
  userId: string;
  roleId: string;
  assignedBy: string;
}

export interface RevokeRoleDto {
  userId: string;
  roleId: string;
  revokedBy: string;
}

@Injectable()
export class UserRolesService {
  private readonly logger = new Logger(UserRolesService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly permissionCacheService: PermissionCacheService,
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Assign a role to a user
   */
  async assignRole(assignRoleDto: AssignRoleDto): Promise<User> {
    const { userId, roleId, assignedBy } = assignRoleDto;

    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Verify role exists
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    // Check if user already has this role
    const hasRole = user.roles?.some((userRole) => userRole.id === roleId);
    if (hasRole) {
      throw new ConflictException(`User already has role ${role.name}`);
    }

    // Assign the role
    if (!user.roles) {
      user.roles = [];
    }
    user.roles.push(role);

    const updatedUser = await this.userRepository.save(user);

    // Invalidate user's permission cache
    this.permissionCacheService.invalidateUserPermissions(userId);

    // Log the assignment
    await this.auditLogService.log({
      actorUserId: assignedBy,
      entityType: 'user_role',
      entityId: userId,
      action: 'assign',
      details: {
        roleId,
        roleName: role.name,
        userId,
      },
    });

    this.logger.log(
      `Role ${role.name} assigned to user ${userId} by ${assignedBy}`,
    );

    return updatedUser;
  }

  /**
   * Revoke a role from a user
   */
  async revokeRole(revokeRoleDto: RevokeRoleDto): Promise<User> {
    const { userId, roleId, revokedBy } = revokeRoleDto;

    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Verify role exists
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    // Check if user has this role
    const hasRole = user.roles?.some((userRole) => userRole.id === roleId);
    if (!hasRole) {
      throw new ConflictException(`User does not have role ${role.name}`);
    }

    // Remove the role
    user.roles = user.roles?.filter((userRole) => userRole.id !== roleId) || [];

    const updatedUser = await this.userRepository.save(user);

    // Invalidate user's permission cache
    this.permissionCacheService.invalidateUserPermissions(userId);

    // Log the revocation
    await this.auditLogService.log({
      actorUserId: revokedBy,
      entityType: 'user_role',
      entityId: userId,
      action: 'revoke',
      details: {
        roleId,
        roleName: role.name,
        userId,
      },
    });

    this.logger.log(
      `Role ${role.name} revoked from user ${userId} by ${revokedBy}`,
    );

    return updatedUser;
  }

  /**
   * Get user's effective permissions
   */
  async getUserEffectivePermissions(userId: string): Promise<string[]> {
    const permissions =
      await this.permissionCacheService.getUserPermissions(userId);
    return Array.from(permissions);
  }

  /**
   * Get users with a specific role
   */
  async getUsersWithRole(roleId: string): Promise<User[]> {
    return this.userRepository
      .createQueryBuilder('user')
      .innerJoin('user.roles', 'role')
      .where('role.id = :roleId', { roleId })
      .leftJoinAndSelect('user.roles', 'userRoles')
      .leftJoinAndSelect('user.permissions', 'userPermissions')
      .getMany();
  }

  /**
   * Get user's roles with permissions
   */
  async getUserRolesWithPermissions(userId: string): Promise<Role[]> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles', 'roles.permissions'],
    });

    return user?.roles || [];
  }

  /**
   * Bulk assign roles to user
   */
  async bulkAssignRoles(
    userId: string,
    roleIds: string[],
    assignedBy: string,
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Get all roles
    const roles = await this.roleRepository.findBy({
      id: In(roleIds),
    });

    if (roles.length !== roleIds.length) {
      throw new NotFoundException('One or more roles not found');
    }

    // Add new roles (avoid duplicates)
    const existingRoleIds = user.roles?.map((role) => role.id) || [];
    const newRoles = roles.filter((role) => !existingRoleIds.includes(role.id));

    if (newRoles.length > 0) {
      user.roles = [...(user.roles || []), ...newRoles];
      await this.userRepository.save(user);

      // Invalidate cache
      this.permissionCacheService.invalidateUserPermissions(userId);

      // Log bulk assignment
      await this.auditLogService.log({
        actorUserId: assignedBy,
        entityType: 'user_role',
        entityId: userId,
        action: 'bulk_assign',
        details: {
          roleIds: newRoles.map((role) => role.id),
          roleNames: newRoles.map((role) => role.name),
          userId,
        },
      });

      this.logger.log(
        `Bulk assigned ${newRoles.length} roles to user ${userId} by ${assignedBy}`,
      );
    }

    return user;
  }
}
