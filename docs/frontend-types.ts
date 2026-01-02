/**
 * Frontend TypeScript Types for Roles & Permissions System
 *
 * Copy this file to your Next.js frontend project:
 * types/auth.ts or lib/types/auth.ts
 */

// ============================================================================
// Permission Constants
// ============================================================================

export const PERMISSIONS = {
  // System
  SYSTEM_SUPERADMIN: 'system.superadmin',
  SYSTEM_ORGANIZATIONS_ALL: 'system.organizations.*',
  SYSTEM_USERS_ALL: 'system.users.*',
  SYSTEM_ROLES_ALL: 'system.roles.*',
  SYSTEM_SETTINGS_ALL: 'system.settings.*',

  // User Module
  USER_ACCOUNT_CREATE: 'user.account.create',
  USER_ACCOUNT_VIEW: 'user.account.view',
  USER_ACCOUNT_EDIT: 'user.account.edit',
  USER_ACCOUNT_DELETE: 'user.account.delete',
  USER_ACCOUNT_LIST: 'user.account.list',
  USER_ROLE_CREATE: 'user.role.create',
  USER_ROLE_VIEW: 'user.role.view',
  USER_ROLE_EDIT: 'user.role.edit',
  USER_ROLE_DELETE: 'user.role.delete',
  USER_ROLE_LIST: 'user.role.list',
  USER_PROFILE_VIEW: 'user.profile.view',
  USER_PROFILE_EDIT: 'user.profile.edit',
  USER_PROFILE_VIEW_OTHERS: 'user.profile.view.others',
  USER_PROFILE_EDIT_OTHERS: 'user.profile.edit.others',

  // Course Module
  COURSE_CREATE: 'course.create',
  COURSE_VIEW: 'course.view',
  COURSE_EDIT: 'course.edit',
  COURSE_DELETE: 'course.delete',
  COURSE_LIST: 'course.list',
  COURSE_ENROLL: 'course.enroll',
  COURSE_PUBLISH: 'course.publish',
  COURSE_CONTENT_CREATE: 'course.content.create',
  COURSE_CONTENT_VIEW: 'course.content.view',
  COURSE_CONTENT_EDIT: 'course.content.edit',
  COURSE_CONTENT_DELETE: 'course.content.delete',
  COURSE_RESOURCE_CREATE: 'course.resource.create',
  COURSE_RESOURCE_VIEW: 'course.resource.view',
  COURSE_RESOURCE_EDIT: 'course.resource.edit',
  COURSE_RESOURCE_DELETE: 'course.resource.delete',
  COURSE_ASSESSMENT_CREATE: 'course.assessment.create',
  COURSE_ASSESSMENT_VIEW: 'course.assessment.view',
  COURSE_ASSESSMENT_EDIT: 'course.assessment.edit',
  COURSE_ASSESSMENT_DELETE: 'course.assessment.delete',
  COURSE_ASSESSMENT_TAKE: 'course.assessment.take',
  COURSE_ASSESSMENT_GRADE: 'course.assessment.grade',
  COURSE_GRADING_VIEW: 'course.grading.view',
  COURSE_GRADING_EDIT: 'course.grading.edit',
  COURSE_PRICING_VIEW: 'course.pricing.view',
  COURSE_PRICING_EDIT: 'course.pricing.edit',

  // Assessment Module
  ASSESSMENT_QUIZ_CREATE: 'assessment.quiz.create',
  ASSESSMENT_QUIZ_VIEW: 'assessment.quiz.view',
  ASSESSMENT_QUIZ_EDIT: 'assessment.quiz.edit',
  ASSESSMENT_QUIZ_DELETE: 'assessment.quiz.delete',
  ASSESSMENT_QUIZ_TAKE: 'assessment.quiz.take',
  ASSESSMENT_ASSIGNMENT_CREATE: 'assessment.assignment.create',
  ASSESSMENT_ASSIGNMENT_VIEW: 'assessment.assignment.view',
  ASSESSMENT_ASSIGNMENT_EDIT: 'assessment.assignment.edit',
  ASSESSMENT_ASSIGNMENT_DELETE: 'assessment.assignment.delete',
  ASSESSMENT_ASSIGNMENT_SUBMIT: 'assessment.assignment.submit',
  ASSESSMENT_ASSIGNMENT_GRADE: 'assessment.assignment.grade',
  ASSESSMENT_PRACTICUM_CREATE: 'assessment.practicum.create',
  ASSESSMENT_PRACTICUM_VIEW: 'assessment.practicum.view',
  ASSESSMENT_PRACTICUM_EDIT: 'assessment.practicum.edit',
  ASSESSMENT_PRACTICUM_DELETE: 'assessment.practicum.delete',

  // Learner Module
  LEARNER_VIEW: 'learner.view',
  LEARNER_PROGRESS_VIEW: 'learner.progress.view',
  LEARNER_PROGRESS_EDIT: 'learner.progress.edit',

  // Coaching Module
  COACHING_VIEW: 'coaching.view',
  COACHING_CREATE: 'coaching.create',
  COACHING_EDIT: 'coaching.edit',
  COACHING_DELETE: 'coaching.delete',

  // Organization Module
  ORGANIZATION_VIEW: 'organization.view',
  ORGANIZATION_CREATE: 'organization.create',
  ORGANIZATION_EDIT: 'organization.edit',
  ORGANIZATION_DELETE: 'organization.delete',
  ORGANIZATION_SETTINGS_VIEW: 'organization.settings.view',
  ORGANIZATION_SETTINGS_EDIT: 'organization.settings.edit',

  // Resource Module
  RESOURCE_CREATE: 'resource.create',
  RESOURCE_VIEW: 'resource.view',
  RESOURCE_EDIT: 'resource.edit',
  RESOURCE_DELETE: 'resource.delete',
  RESOURCE_LIST: 'resource.list',

  // Question Library
  QUESTION_CREATE: 'question.create',
  QUESTION_VIEW: 'question.view',
  QUESTION_EDIT: 'question.edit',
  QUESTION_DELETE: 'question.delete',
  QUESTION_LIST: 'question.list',

  // AI Module
  AI_GENERATE: 'ai.generate',
  AI_VIEW: 'ai.view',
  AI_LIST: 'ai.list',

  // Exam Module
  EXAM_CREATE: 'assessment.create',
  EXAM_VIEW: 'assessment.view',
  EXAM_EDIT: 'assessment.edit',
  EXAM_DELETE: 'assessment.delete',
  EXAM_LIST: 'assessment.list',
  EXAM_TAKE: 'assessment.take',
  EXAM_GRADE: 'assessment.grade',

  // Dashboard Permissions (Critical for Routing)
  DASHBOARD_SUPERADMIN_VIEW: 'dashboard.superadmin.view',
  DASHBOARD_ADMIN_VIEW: 'dashboard.admin.view',
  DASHBOARD_INSTRUCTOR_VIEW: 'dashboard.instructor.view',
  DASHBOARD_COACH_VIEW: 'dashboard.coach.view',
  DASHBOARD_LEARNER_VIEW: 'dashboard.learner.view',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

// ============================================================================
// User Types
// ============================================================================

export interface UserOrganization {
  organizationId: string;
  organizationName: string;
  isAdmin: boolean;
  role: string | null;
  status: string | null;
}

export interface User {
  userId: string;
  email: string;
  username: string;
  roles: string[];
  permissions: string[];
  userOrganizations: UserOrganization[];
}

export interface LoginResponse {
  userId: string;
  username: string;
  email: string;
  image: string | null;
  access_token: string;
  roles: string[];
  permissions: string[];
}

// ============================================================================
// Auth Context Types
// ============================================================================

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

// ============================================================================
// Permission Helper Types
// ============================================================================

export interface PermissionHelpers {
  hasPermission: (permission: Permission | string) => boolean;
  hasAnyPermission: (permissions: (Permission | string)[]) => boolean;
  hasAllPermissions: (permissions: (Permission | string)[]) => boolean;
  getDashboardRoute: () => string | null;
  isSuperadmin: () => boolean;
  permissions: string[];
}

// ============================================================================
// Dashboard Route Mapping
// ============================================================================

export const DASHBOARD_ROUTES = {
  [PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW]: '/dashboard/superadmin',
  [PERMISSIONS.DASHBOARD_ADMIN_VIEW]: '/dashboard/admin',
  [PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW]: '/dashboard/instructor',
  [PERMISSIONS.DASHBOARD_COACH_VIEW]: '/dashboard/coach',
  [PERMISSIONS.DASHBOARD_LEARNER_VIEW]: '/dashboard/learner',
} as const;

export type DashboardRoute = typeof DASHBOARD_ROUTES[keyof typeof DASHBOARD_ROUTES];

// ============================================================================
// Role Names (for reference)
// ============================================================================

export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  COACH: 'coach',
  LEARNER: 'learner',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];


