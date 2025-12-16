import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PermissionCacheService } from '../services/permission-cache.service';
import { PermissionHelperService } from '../services/permission-helper.service';
import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

interface RequestUser {
  userId: string;
  userOrganizations?: Array<{ organizationId: string }>;
  permissions?: string[] | Set<string>;
}

interface RequestWithUser {
  user?: RequestUser;
  params?: { organizationId?: string };
  body?: { organizationId?: string };
  query?: { organizationId?: string };
}

@Injectable()
export class OrganizationPermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionCacheService: PermissionCacheService,
    private readonly permissionHelper: PermissionHelperService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.userId) {
      throw new ForbiddenException('User not authenticated');
    }

    // Get user's effective permissions (cached)
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(user.userId);

    // Superadmin bypass - has all permissions and can access all organizations
    if (userPermissions.has(SYSTEM_PERMISSIONS.SUPERADMIN)) {
      return true;
    }

    // Check permissions if required
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasAllPermissions = requiredPermissions.every((permission) =>
        userPermissions.has(permission),
      );

      if (!hasAllPermissions) {
        const missingPermissions = requiredPermissions.filter(
          (permission) => !userPermissions.has(permission),
        );

        throw new ForbiddenException(
          `Missing required permissions: ${missingPermissions.join(', ')}`,
        );
      }
    }

    // Check organization access if organizationId is in request
    const organizationId: string | undefined =
      request.params?.organizationId ||
      request.body?.organizationId ||
      request.query?.organizationId;

    if (organizationId) {
      const canAccess = await this.permissionHelper.canAccessOrganization(
        user.userId,
        organizationId,
        user.userOrganizations,
      );

      if (!canAccess) {
        throw new ForbiddenException(
          'You do not have access to this organization',
        );
      }
    }

    return true;
  }
}
