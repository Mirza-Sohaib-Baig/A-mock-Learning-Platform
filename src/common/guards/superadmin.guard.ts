import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SUPERADMIN_KEY } from '../decorators/superadmin.decorator';

@Injectable()
export class SuperadminGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isSuperadminRequired = this.reflector.getAllAndOverride<boolean>(SUPERADMIN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (!isSuperadminRequired) {
      return true; // If not marked as superadmin-only, allow access
    }
    
    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      return false; // No user found
    }
    
    // Check if user has superadmin role
    const hasSuperadminRole = user.roles?.some((role: any) => {
      if (typeof role === 'string') {
        return role === 'superadmin';
      } else if (role && typeof role === 'object' && 'name' in role) {
        return role.name === 'superadmin';
      }
      return false;
    });
    
    return hasSuperadminRole;
  }
}
