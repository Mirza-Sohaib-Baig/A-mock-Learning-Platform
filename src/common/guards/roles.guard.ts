import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    // Log user info for debugging
    console.log('🔐 RolesGuard - Checking access:', {
      requiredRoles,
      userRoles: user?.roles,
      userId: user?.userId,
      email: user?.email,
    });

    // Check if user has superadmin role - superadmin bypasses all role restrictions
    const hasSuperadminRole = user.roles?.some((role: any) => {
      if (typeof role === 'string') {
        return role === 'superadmin';
      } else if (role && typeof role === 'object' && 'name' in role) {
        return role.name === 'superadmin';
      }
      return false;
    });

    if (hasSuperadminRole) {
      console.log('✅ RolesGuard - Superadmin access granted');
      return true; // Superadmin has access to everything
    }

    // Check if user has any of the required roles
    const hasRequiredRole = requiredRoles.some((role) =>
      user.roles?.includes(role),
    );

    console.log(
      hasRequiredRole
        ? '✅ RolesGuard - Access granted'
        : '❌ RolesGuard - Access denied. User roles:',
      user?.roles,
      'does not include required roles:',
      requiredRoles,
    );

    return hasRequiredRole;
  }
}
