/**
 * Permission Conflicts Utility
 *
 * Defines which permissions cannot coexist based on personas and system rules.
 * This ensures that conflicting permissions are never assigned together.
 */

import {
  SYSTEM_PERMISSIONS,
  USER_PERMISSIONS,
  DASHBOARD_PERMISSIONS,
  COURSE_PERMISSIONS,
  LEARNER_PERMISSIONS,
  COACHING_PERMISSIONS,
  RRI_PERMISSIONS,
  RESOURCE_PERMISSIONS,
  EVENT_PERMISSIONS,
  ASSESSMENT_PERMISSIONS,
  EXAM_PERMISSIONS,
  REPORT_PERMISSIONS,
  ORGANIZATION_PERMISSIONS,
  CASE_PERMISSIONS,
} from '../constants/permissions.constants';

/**
 * Permission conflict groups
 * Permissions within the same group cannot coexist
 */
export const PERMISSION_CONFLICT_GROUPS = {
  // System permissions - only superadmin should have these
  SYSTEM_PERMISSIONS: [
    SYSTEM_PERMISSIONS.SUPERADMIN,
    SYSTEM_PERMISSIONS.ORGANIZATIONS_ALL,
    SYSTEM_PERMISSIONS.USERS_ALL,
    SYSTEM_PERMISSIONS.ROLES_ALL,
    SYSTEM_PERMISSIONS.SETTINGS_ALL,
  ],

  // Dashboard permissions - mutually exclusive (one dashboard per user)
  DASHBOARD_PERMISSIONS: [
    DASHBOARD_PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
    DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW,
    DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
    DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
    DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW,
  ],

  // User account management - admin-only permissions
  ADMIN_ONLY_ACCOUNT_MANAGEMENT: [
    USER_PERMISSIONS.ACCOUNT_CREATE,
    USER_PERMISSIONS.ACCOUNT_VIEW,
    USER_PERMISSIONS.ACCOUNT_EDIT,
    USER_PERMISSIONS.ACCOUNT_DELETE,
    USER_PERMISSIONS.ACCOUNT_LIST,
  ],

  // User role management - admin-only permissions
  ADMIN_ONLY_ROLE_MANAGEMENT: [
    USER_PERMISSIONS.ROLE_CREATE,
    USER_PERMISSIONS.ROLE_EDIT,
    USER_PERMISSIONS.ROLE_DELETE,
  ],

  // RRI permissions - learner-only for taking, admin-only for viewing
  RRI_TAKE_ONLY: [RRI_PERMISSIONS.RRI_TAKE],
  RRI_VIEW_ONLY: [RRI_PERMISSIONS.RRI_VIEW],
} as const;

/**
 * Persona-specific permission sets
 * These define which permissions belong to which persona
 */
export const PERSONA_PERMISSION_SETS = {
  superadmin: {
    allowed: [
      // System permissions
      SYSTEM_PERMISSIONS.SUPERADMIN,
      SYSTEM_PERMISSIONS.ORGANIZATIONS_ALL,
      SYSTEM_PERMISSIONS.USERS_ALL,
      SYSTEM_PERMISSIONS.ROLES_ALL,
      SYSTEM_PERMISSIONS.SETTINGS_ALL,
      // User management (all admin permissions)
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT,
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_LIST,
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      USER_PERMISSIONS.PROFILE_VIEW_OTHERS,
      USER_PERMISSIONS.PROFILE_EDIT_OTHERS,
      // Course management (all admin permissions)
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      // COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      // COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      COURSE_PERMISSIONS.PRICING_VIEW,
      COURSE_PERMISSIONS.PRICING_EDIT,
      // Organization permissions (all)
      ORGANIZATION_PERMISSIONS.ORGANIZATION_VIEW,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_CREATE,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_EDIT,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_DELETE,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_SETTINGS_VIEW,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_SETTINGS_EDIT,
      // Resources (all)
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Exams (all)
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_LIST,
      // EXAM_PERMISSIONS.EXAM_TAKE,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Reports (all)
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // Assessments (all)
      ASSESSMENT_PERMISSIONS.QUIZ_CREATE,
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_EDIT,
      ASSESSMENT_PERMISSIONS.QUIZ_DELETE,
      // ASSESSMENT_PERMISSIONS.QUIZ_TAKE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_DELETE,
      // ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT, // Learner-specific
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_CREATE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      ASSESSMENT_PERMISSIONS.PRACTICUM_EDIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_DELETE,
      // RRI (all permissions except take - create, view, list, assign, update)
      RRI_PERMISSIONS.RRI_ASSIGN,
      RRI_PERMISSIONS.RRI_UPDATE,
      RRI_PERMISSIONS.RRI_VIEW,
      // RRI_PERMISSIONS.RRI_TAKE, // Learner-specific
      RRI_PERMISSIONS.RRI_LIST,
      // Events (all except register)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_LIST,
      // EVENT_PERMISSIONS.EVENT_REGISTER, // Learner-specific
      // Learner management (all)
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Coaching (all)
      COACHING_PERMISSIONS.COACHING_VIEW,
      COACHING_PERMISSIONS.COACHING_CREATE,
      COACHING_PERMISSIONS.COACHING_EDIT,
      COACHING_PERMISSIONS.COACHING_DELETE,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
    ],
    // Superadmin can have any permission - no conflicts
    conflicts: [],
  },

  admin: {
    allowed: [
      // User management
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT,
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_LIST,
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      USER_PERMISSIONS.PROFILE_VIEW_OTHERS,
      USER_PERMISSIONS.PROFILE_EDIT_OTHERS,
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      COURSE_PERMISSIONS.PRICING_VIEW,
      COURSE_PERMISSIONS.PRICING_EDIT,
      // Organization permissions removed - only superadmin can manage organizations
      // Resources
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Exams
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Assignments
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_DELETE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      // Reports
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // Events
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW,
    ],
    conflicts: [
      // Admin cannot have learner-specific permissions
      COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      // Admin cannot have RRI permissions
      RRI_PERMISSIONS.RRI_VIEW,
      RRI_PERMISSIONS.RRI_LIST,
      RRI_PERMISSIONS.RRI_TAKE,
      RRI_PERMISSIONS.RRI_ASSIGN,
      RRI_PERMISSIONS.RRI_UPDATE,
      // Admin cannot have other dashboard views
      ...PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.filter(
        (p) => p !== DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW,
      ),
    ],
  },

  instructor: {
    allowed: [
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_LIST,
      // Content management
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      // Assessment management
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      // Resources
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      // Grading
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_CREATE,
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_EDIT,
      ASSESSMENT_PERMISSIONS.QUIZ_DELETE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_DELETE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_CREATE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      ASSESSMENT_PERMISSIONS.PRACTICUM_EDIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_DELETE,
      // Exams
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Profile
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Events
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
    ],
    conflicts: [
      // Instructor cannot have admin permissions
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT,
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT,
      // Instructor cannot have learner-specific permissions
      COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      // Instructor cannot have learner management
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Instructor cannot have RRI permissions
      RRI_PERMISSIONS.RRI_VIEW,
      RRI_PERMISSIONS.RRI_TAKE,
      // Instructor cannot have other dashboard views
      ...PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.filter(
        (p) => p !== DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
      ),
    ],
  },

  coach: {
    allowed: [
      // Learner management
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Course view (read-only)
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      // Assessment viewing and grading
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      // Coaching
      COACHING_PERMISSIONS.COACHING_VIEW,
      COACHING_PERMISSIONS.COACHING_CREATE,
      COACHING_PERMISSIONS.COACHING_EDIT,
      COACHING_PERMISSIONS.COACHING_DELETE,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      // Exams
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Profile
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Events
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
    ],
    conflicts: [
      // Coach cannot have admin permissions
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT,
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT,
      // Coach cannot create/edit courses
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      // Coach cannot have learner-specific permissions
      COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      // Coach cannot have RRI permissions
      RRI_PERMISSIONS.RRI_VIEW,
      RRI_PERMISSIONS.RRI_TAKE,
      // Coach cannot have other dashboard views
      ...PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.filter(
        (p) => p !== DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
      ),
    ],
  },

  learner: {
    allowed: [
      // Course access
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      // Assessment access
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      // Resources
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_TAKE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      // Exams
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_TAKE,
      // Profile (own profile only)
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // RRI (take only - learners can take RRI assessments)
      RRI_PERMISSIONS.RRI_TAKE,
      RRI_PERMISSIONS.RRI_VIEW,
      // Events (view, list, and register for learners)
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_LIST,
      EVENT_PERMISSIONS.EVENT_REGISTER,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW,
    ],
    conflicts: [
      // Learner cannot have admin permissions
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT,
      ...PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT,
      // Learner cannot create/edit courses
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      // Learner cannot have learner management
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Learner cannot have coaching
      COACHING_PERMISSIONS.COACHING_VIEW,
      COACHING_PERMISSIONS.COACHING_CREATE,
      COACHING_PERMISSIONS.COACHING_EDIT,
      COACHING_PERMISSIONS.COACHING_DELETE,
      // Learner cannot have other dashboard views
      ...PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.filter(
        (p) => p !== DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW,
      ),
    ],
  },
} as const;

/**
 * Validates permissions against persona conflicts
 * @param permissionNames Array of permission names to validate
 * @param persona The persona this role extends (admin, instructor, coach, learner)
 * @returns Object with isValid flag and array of conflict errors
 */
export function validatePermissionsForPersona(
  permissionNames: string[],
  persona: string | null,
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (persona === 'superadmin') {
    // Superadmin can have any permission, but typically only system.superadmin
    // Allow it for now, but warn if they have other permissions
    return { isValid: true, errors: [] };
  }

  // If no persona is set, still validate against global restrictions
  // (system permissions, multiple dashboards, etc.)
  if (!persona) {
    // Check for system permissions (should only be for superadmin)
    const systemPermissions = permissionNames.filter((p) =>
      PERMISSION_CONFLICT_GROUPS.SYSTEM_PERMISSIONS.includes(p as any),
    );
    if (systemPermissions.length > 0) {
      errors.push(
        `System permissions found: ${systemPermissions.join(', ')}. System permissions are only allowed for superadmin persona.`,
      );
    }

    // Check for multiple dashboard permissions (mutually exclusive)
    const dashboardPermissions = permissionNames.filter((p) =>
      PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.includes(p as any),
    );
    if (dashboardPermissions.length > 1) {
      errors.push(
        `Multiple dashboard permissions found: ${dashboardPermissions.join(', ')}. Only one dashboard permission is allowed.`,
      );
    }

    // If there are errors, return them; otherwise allow (for backward compatibility)
    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  const personaConfig =
    PERSONA_PERMISSION_SETS[persona as keyof typeof PERSONA_PERMISSION_SETS];
  if (!personaConfig) {
    errors.push(`Unknown persona: ${persona}`);
    return { isValid: false, errors };
  }

  // Check for conflicts with persona
  for (const permissionName of permissionNames) {
    if (
      (personaConfig.conflicts as readonly string[]).includes(permissionName)
    ) {
      errors.push(
        `Permission '${permissionName}' conflicts with persona '${persona}'`,
      );
    }
  }

  // Check for multiple dashboard permissions (mutually exclusive)
  const dashboardPermissions = permissionNames.filter((p) =>
    PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.includes(p as any),
  );
  if (dashboardPermissions.length > 1) {
    errors.push(
      `Multiple dashboard permissions found: ${dashboardPermissions.join(', ')}. Only one dashboard permission is allowed.`,
    );
  }

  // Check for system permissions (should only be for superadmin)
  const systemPermissions = permissionNames.filter((p) =>
    PERMISSION_CONFLICT_GROUPS.SYSTEM_PERMISSIONS.includes(p as any),
  );
  if (systemPermissions.length > 0 && persona !== 'superadmin') {
    errors.push(
      `System permissions found: ${systemPermissions.join(', ')}. System permissions are only allowed for superadmin persona.`,
    );
  }

  // Check for admin-only permissions with non-admin personas
  if (persona !== 'admin') {
    const adminPermissions = permissionNames.filter((p) =>
      PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT.includes(
        p as any,
      ),
    );
    if (adminPermissions.length > 0) {
      errors.push(
        `Admin-only permissions found: ${adminPermissions.join(', ')}. These permissions are only allowed for admin persona.`,
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates permissions against base role
 * Ensures that permissions assigned to a role extending a base role
 * are compatible with that base role's persona
 * @param permissionNames Array of permission names to validate
 * @param baseRoleId ID of the base role this role extends
 * @param baseRolePersona Persona of the base role (if known)
 * @returns Object with isValid flag and array of conflict errors
 */
export async function validatePermissionsForBaseRole(
  permissionNames: string[],
  baseRoleId: string | null,
  baseRolePersona: string | null = null,
): Promise<{ isValid: boolean; errors: string[] }> {
  if (!baseRoleId) {
    // No base role, no validation needed
    return { isValid: true, errors: [] };
  }

  // If persona is provided, use it; otherwise we'd need to fetch the base role
  if (baseRolePersona) {
    return validatePermissionsForPersona(permissionNames, baseRolePersona);
  }

  // If persona not provided, we can't validate
  // This should be handled by the service that calls this
  return { isValid: true, errors: [] };
}

/**
 * Gets permission restrictions for a persona
 * Returns which permissions are disallowed/allowed for the frontend to use
 * @param persona The persona to get restrictions for (admin, instructor, coach, learner)
 * @returns Object with disallowed permissions, allowed permissions, and categorized restrictions
 */
export function getPermissionRestrictionsForPersona(persona: string | null): {
  persona: string | null;
  disallowedPermissions: string[];
  allowedPermissions: string[];
  restrictionsByCategory: Record<
    string,
    { disallowed: string[]; reason: string }
  >;
  globalRestrictions: Record<string, { disallowed: string[]; reason: string }>;
} {
  const disallowedPermissions: string[] = [];
  const allowedPermissions: string[] = [];
  const restrictionsByCategory: Record<
    string,
    { disallowed: string[]; reason: string }
  > = {};
  const globalRestrictions: Record<
    string,
    { disallowed: string[]; reason: string }
  > = {};

  // Global restrictions (apply to all)
  globalRestrictions.multipleDashboards = {
    disallowed: [...PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS],
    reason: 'Only one dashboard permission is allowed per role',
  };

  globalRestrictions.systemPermissions = {
    disallowed: [...PERMISSION_CONFLICT_GROUPS.SYSTEM_PERMISSIONS],
    reason: 'System permissions are only allowed for superadmin persona',
  };

  if (!persona || persona === 'superadmin') {
    // Superadmin can have any permission
    return {
      persona,
      disallowedPermissions: [],
      allowedPermissions: [],
      restrictionsByCategory: {},
      globalRestrictions,
    };
  }

  const personaConfig =
    PERSONA_PERMISSION_SETS[persona as keyof typeof PERSONA_PERMISSION_SETS];
  if (!personaConfig) {
    return {
      persona,
      disallowedPermissions: [],
      allowedPermissions: [],
      restrictionsByCategory: {},
      globalRestrictions,
    };
  }

  // Get disallowed permissions from conflicts
  disallowedPermissions.push(...personaConfig.conflicts);

  // Get allowed permissions
  allowedPermissions.push(...personaConfig.allowed);

  // Categorize restrictions
  const accountManagementConflicts = personaConfig.conflicts.filter((p) =>
    PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ACCOUNT_MANAGEMENT.includes(p as any),
  );
  if (accountManagementConflicts.length > 0) {
    restrictionsByCategory.accountManagement = {
      disallowed: accountManagementConflicts,
      reason: 'Account management permissions are admin-only',
    };
  }

  const roleManagementConflicts = personaConfig.conflicts.filter((p) =>
    PERMISSION_CONFLICT_GROUPS.ADMIN_ONLY_ROLE_MANAGEMENT.includes(p as any),
  );
  if (roleManagementConflicts.length > 0) {
    restrictionsByCategory.roleManagement = {
      disallowed: roleManagementConflicts,
      reason: 'Role management permissions are admin-only',
    };
  }

  const rriConflicts = personaConfig.conflicts.filter((p) =>
    [RRI_PERMISSIONS.RRI_VIEW, RRI_PERMISSIONS.RRI_TAKE].includes(p as any),
  );
  if (rriConflicts.length > 0) {
    restrictionsByCategory.rri = {
      disallowed: rriConflicts,
      reason:
        persona === 'learner'
          ? 'Learners can only take RRI, not view it'
          : 'RRI permissions are not allowed for this persona',
    };
  }

  const dashboardConflicts = personaConfig.conflicts.filter((p) =>
    PERMISSION_CONFLICT_GROUPS.DASHBOARD_PERMISSIONS.includes(p as any),
  );
  if (dashboardConflicts.length > 0) {
    restrictionsByCategory.dashboard = {
      disallowed: dashboardConflicts,
      reason: 'Only one dashboard permission is allowed per role',
    };
  }

  return {
    persona,
    disallowedPermissions,
    allowedPermissions,
    restrictionsByCategory,
    globalRestrictions,
  };
}
