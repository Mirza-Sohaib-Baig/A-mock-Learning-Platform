import { SetMetadata } from '@nestjs/common';
import { PERMISSIONS_KEY } from './permissions.decorator';

/**
 * Decorator to require permissions for organization-scoped endpoints
 * This automatically checks both permissions and organization access
 * @param permissions Array of permission names required
 * @example @OrganizationPermissions('course.create', 'course.edit')
 */
export const OrganizationPermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);



