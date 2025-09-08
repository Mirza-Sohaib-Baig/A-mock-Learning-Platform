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
      return true; // Superadmin has access to everything
    }
    
    return requiredRoles.some(role => user.roles?.includes(role));
  }
}