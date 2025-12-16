import { Injectable } from '@nestjs/common';
import { PermissionCacheService } from './permission-cache.service';
import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

/**
 * Helper service for permission-related operations
 * Provides centralized permission checking logic
 */
@Injectable()
export class PermissionHelperService {
  constructor(
    private readonly permissionCacheService: PermissionCacheService,
  ) {}

  /**
   * Check if user has a specific permission
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(userId);
    return userPermissions.has(permission);
  }

  /**
   * Check if user has all specified permissions
   */
  async hasAllPermissions(
    userId: string,
    permissions: string[],
  ): Promise<boolean> {
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(userId);
    return permissions.every((permission) => userPermissions.has(permission));
  }

  /**
   * Check if user has any of the specified permissions
   */
  async hasAnyPermission(
    userId: string,
    permissions: string[],
  ): Promise<boolean> {
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(userId);
    return permissions.some((permission) => userPermissions.has(permission));
  }

  /**
   * Check if user is superadmin (via permission, not role name)
   */
  async isSuperadmin(userId: string): Promise<boolean> {
    return this.hasPermission(userId, SYSTEM_PERMISSIONS.SUPERADMIN);
  }

  /**
   * Check if user can access a specific organization
   * Superadmin can access all organizations
   */
  async canAccessOrganization(
    userId: string,
    organizationId: string,
    userOrganizations?: Array<{ organizationId: string }>,
  ): Promise<boolean> {
    // Superadmin can access all organizations
    if (await this.isSuperadmin(userId)) {
      return true;
    }

    // Check if user belongs to the organization
    if (userOrganizations) {
      return userOrganizations.some(
        (org) => org.organizationId === organizationId,
      );
    }

    return false;
  }

  /**
   * Get user's effective permissions
   */
  async getUserPermissions(userId: string): Promise<Set<string>> {
    return this.permissionCacheService.getUserPermissions(userId);
  }

  /**
   * Check if user has permission for a specific module
   */
  async hasModulePermission(
    userId: string,
    module: string,
    action?: string,
  ): Promise<boolean> {
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(userId);

    // Superadmin has all module permissions
    if (userPermissions.has(SYSTEM_PERMISSIONS.SUPERADMIN)) {
      return true;
    }

    if (action) {
      // Check for specific module.action permission
      const permission = `${module}.${action}`;
      return userPermissions.has(permission);
    } else {
      // Check for any permission in the module
      const modulePrefix = `${module}.`;
      return Array.from(userPermissions).some((perm) =>
        perm.startsWith(modulePrefix),
      );
    }
  }
}



