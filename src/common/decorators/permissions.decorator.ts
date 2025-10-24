import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to require specific permissions for access
 * @param permissions Array of permission names required
 * @example @RequirePermissions('course.content.create', 'course.content.edit')
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Decorator to require ANY of the specified permissions (at least one)
 * @param permissions Array of permission names, user needs at least one
 * @example @RequireAnyPermission('course.content.view', 'course.content.edit')
 */
export const RequireAnyPermission = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Decorator to require ALL specified permissions (all must be present)
 * @param permissions Array of permission names, user needs all
 * @example @RequireAllPermissions('course.content.create', 'course.content.edit')
 */
export const RequireAllPermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
