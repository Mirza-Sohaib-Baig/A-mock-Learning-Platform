import { User } from '../../modules/users/entities/user.entity';
import { UserOrganization } from '../../modules/organizations/entities/user-organization.entity';
import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

export class TenantFilterUtils {
  /**
   * Check if user is a superadmin (via permission, not role name)
   */
  static isSuperadmin(user: any): boolean {
    if (!user) return false;

    // Check permissions array (loaded from JWT strategy)
    if (user.permissions && Array.isArray(user.permissions)) {
      return user.permissions.includes(SYSTEM_PERMISSIONS.SUPERADMIN);
    }

    // Fallback: check if permissions is a Set
    if (user.permissions && user.permissions instanceof Set) {
      return user.permissions.has(SYSTEM_PERMISSIONS.SUPERADMIN);
    }

    return false;
  }

  /**
   * Get user's organization IDs
   */
  static getUserOrganizationIds(user: any): string[] {
    if (!user) return [];

    // If userOrganizations is not loaded, we need to load it
    if (!user.userOrganizations) {
      // This will be handled by the service layer
      return [];
    }

    // Handle both entity objects and mapped objects from JWT strategy
    return user.userOrganizations
      .map((userOrg: any) => {
        // Handle both UserOrganization entity and mapped object
        return userOrg.organizationId || (userOrg as UserOrganization).organizationId;
      })
      .filter((id: string) => id != null); // Filter out null/undefined values
  }

  /**
   * Check if user is admin of any organization
   */
  static isOrganizationAdmin(user: any): boolean {
    if (!user || !user.userOrganizations) return false;

    return user.userOrganizations.some(
      (userOrg: UserOrganization) => userOrg.isAdmin,
    );
  }

  /**
   * Get organization filter conditions for queries
   */
  static getOrganizationFilterConditions(
    user: any,
    alias: string = 'entity',
  ): any {
    if (this.isSuperadmin(user)) {
      return {}; // Superadmin sees everything
    }

    // All non-superadmin users (including learners) should only see data from their organization
    const organizationIds = this.getUserOrganizationIds(user);
    if (organizationIds.length === 0) {
      return { [`${alias}.organizationId`]: null }; // No access to any organization data for users without org
    }

    return { [`${alias}.organizationId`]: { $in: organizationIds } };
  }

  /**
   * Check if user is a learner (student) - via permissions
   */
  static isLearner(user: any): boolean {
    if (!user) return false;

    // Check permissions array (loaded from JWT strategy)
    if (user.permissions && Array.isArray(user.permissions)) {
      return (
        user.permissions.includes('courses.course.view') ||
        user.permissions.includes('courses.course.enroll') ||
        user.permissions.some((p: string) => p.startsWith('learner.'))
      );
    }

    // Fallback: check if permissions is a Set
    if (user.permissions && user.permissions instanceof Set) {
      return (
        user.permissions.has('courses.course.view') ||
        user.permissions.has('courses.course.enroll') ||
        Array.from(user.permissions).some((p: string) =>
          p.startsWith('learner.'),
        )
      );
    }

    return false;
  }

  /**
   * Get organization filter conditions for TypeORM QueryBuilder
   */
  static getOrganizationQueryBuilderConditions(
    queryBuilder: any,
    user: any,
    organizationField: string = 'organizationId',
  ): any {
    if (!user) {
      return queryBuilder;
    }

    if (this.isSuperadmin(user)) {
      return queryBuilder; // Superadmin sees everything
    }

    // All non-superadmin users (including learners) should only see courses from their organization
    const organizationIds = this.getUserOrganizationIds(user);
    if (organizationIds.length === 0) {
      // No access for users without org - return empty result set
      return queryBuilder.andWhere('1 = 0'); // This ensures no results are returned
    }

    // Filter out any null/undefined values
    const validOrganizationIds = organizationIds.filter((id) => id != null);
    if (validOrganizationIds.length === 0) {
      return queryBuilder.andWhere('1 = 0'); // No valid orgs, return empty result
    }

    return queryBuilder.andWhere(
      `${organizationField} IN (:...organizationIds)`,
      {
        organizationIds: validOrganizationIds,
      },
    );
  }

  /**
   * Check if user can access specific organization data
   */
  static canAccessOrganizationData(user: any, organizationId: string): boolean {
    if (this.isSuperadmin(user)) {
      return true; // Superadmin can access everything
    }

    const userOrganizationIds = this.getUserOrganizationIds(user);
    return userOrganizationIds.includes(organizationId);
  }

  /**
   * Get user's role within a specific organization
   */
  static getUserOrganizationRole(
    user: any,
    organizationId: string,
  ): string | null {
    if (!user || !user.userOrganizations) return null;

    const userOrg = user.userOrganizations.find(
      (userOrg: UserOrganization) => userOrg.organizationId === organizationId,
    );

    return userOrg ? userOrg.role : null;
  }

  /**
   * Check if user is admin of a specific organization
   */
  static isAdminOfOrganization(user: any, organizationId: string): boolean {
    if (!user || !user.userOrganizations) return false;

    const userOrg = user.userOrganizations.find(
      (userOrg: UserOrganization) => userOrg.organizationId === organizationId,
    );

    return userOrg ? userOrg.isAdmin : false;
  }

  /**
   * Get data access level for user
   */
  static getDataAccessLevel(
    user: any,
  ): 'superadmin' | 'organization_admin' | 'organization_user' | 'no_access' {
    if (this.isSuperadmin(user)) {
      return 'superadmin';
    }

    if (this.isOrganizationAdmin(user)) {
      return 'organization_admin';
    }

    const organizationIds = this.getUserOrganizationIds(user);
    if (organizationIds.length > 0) {
      return 'organization_user';
    }

    return 'no_access';
  }
}
