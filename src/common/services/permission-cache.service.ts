import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../modules/users/entities/user.entity';
import { Role } from '../../modules/roles/entities/role.entity';
import { Permission } from '../../modules/permissions/entities/permission.entity';
import {
  SYSTEM_PERMISSIONS,
  isSuperadminPermission,
} from '../constants/permissions.constants';

@Injectable()
export class PermissionCacheService {
  private readonly logger = new Logger(PermissionCacheService.name);
  private readonly permissionCache = new Map<string, Set<string>>();
  private readonly cacheExpiry = new Map<string, number>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  /**
   * Get user's effective permissions (cached)
   */
  async getUserPermissions(userId: string): Promise<Set<string>> {
    const cacheKey = `user_permissions:${userId}`;

    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      this.logger.debug(`Cache hit for user ${userId}`);
      return this.permissionCache.get(cacheKey)!;
    }

    // Fetch from database
    this.logger.debug(`Cache miss for user ${userId}, fetching from DB`);
    const permissions = await this.fetchUserPermissionsFromDB(userId);

    // Cache the result
    this.permissionCache.set(cacheKey, permissions);
    this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_TTL);

    return permissions;
  }

  /**
   * Invalidate user's permission cache
   */
  invalidateUserPermissions(userId: string): void {
    const cacheKey = `user_permissions:${userId}`;
    this.permissionCache.delete(cacheKey);
    this.cacheExpiry.delete(cacheKey);
    this.logger.debug(`Invalidated cache for user ${userId}`);
  }

  /**
   * Invalidate all users who have a specific role
   */
  async invalidateRoleUsers(roleId: string): Promise<void> {
    // Find all users with this role
    const users = await this.userRepository
      .createQueryBuilder('user')
      .innerJoin('user.roles', 'role')
      .where('role.id = :roleId', { roleId })
      .select(['user.userId'])
      .getMany();

    // Invalidate their caches
    users.forEach((user) => {
      this.invalidateUserPermissions(user.userId);
    });

    this.logger.debug(
      `Invalidated cache for ${users.length} users with role ${roleId}`,
    );
  }

  /**
   * Clear all cached permissions
   */
  clearAllCache(): void {
    this.permissionCache.clear();
    this.cacheExpiry.clear();
    this.logger.debug('Cleared all permission cache');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.permissionCache.size,
      keys: Array.from(this.permissionCache.keys()),
    };
  }

  private async fetchUserPermissionsFromDB(
    userId: string,
  ): Promise<Set<string>> {
    // Use query builder to ensure we get fresh data and bypass any entity caching
    // This is critical when roles are updated - we need the latest role/permission data
    const user = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles')
      .leftJoinAndSelect('roles.permissions', 'rolePermissions')
      .leftJoinAndSelect('user.permissions', 'userPermissions')
      .where('user.userId = :userId', { userId })
      .getOne();

    if (!user) {
      this.logger.warn(`User ${userId} not found`);
      return new Set();
    }

    const permissions = new Set<string>();

    // Add direct user permissions
    if (user.permissions) {
      user.permissions.forEach((permission) => {
        permissions.add(permission.name);
      });
    }

    // Add permissions from roles
    if (user.roles) {
      user.roles.forEach((role) => {
        if (role.permissions) {
          role.permissions.forEach((permission) => {
            permissions.add(permission.name);
          });
        }
      });
    }

    // Check for superadmin permission - if present, grant all permissions
    if (permissions.has(SYSTEM_PERMISSIONS.SUPERADMIN)) {
      this.logger.debug(
        `User ${userId} has superadmin permission - granting all permissions`,
      );
      return this.getAllSystemPermissions();
    }

    this.logger.debug(
      `User ${userId} has ${permissions.size} effective permissions`,
    );
    return permissions;
  }

  /**
   * Get all system permissions (for superadmin)
   */
  private async getAllSystemPermissions(): Promise<Set<string>> {
    const allPermissions = await this.permissionRepository.find({
      where: { isActive: true },
    });

    const permissionSet = new Set<string>();
    allPermissions.forEach((permission) => {
      permissionSet.add(permission.name);
    });

    return permissionSet;
  }

  private isCacheValid(cacheKey: string): boolean {
    const expiry = this.cacheExpiry.get(cacheKey);
    return expiry ? Date.now() < expiry : false;
  }
}
