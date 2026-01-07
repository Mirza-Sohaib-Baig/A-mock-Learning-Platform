/**
 * Permission Constants
 *
 * All permission names used throughout the system.
 * This ensures type safety and prevents magic strings.
 */

// System Permissions (Superadmin only)
export const SYSTEM_PERMISSIONS = {
  SUPERADMIN: 'system.superadmin',
} as const;

// User Module Permissions
export const USER_PERMISSIONS = {
  // Account Management
  ACCOUNT_CREATE: 'users.account.create',
  ACCOUNT_VIEW: 'users.account.view',
  ACCOUNT_EDIT: 'users.account.update',
  ACCOUNT_DELETE: 'users.account.delete',
  ACCOUNT_LIST: 'users.account.list',

  // Role Management
  ROLE_CREATE: 'users.roles.create',
  ROLE_VIEW: 'users.roles.view',
  ROLE_EDIT: 'users.roles.update',
  ROLE_DELETE: 'users.roles.delete',
  ROLE_LIST: 'users.roles.list',

  // Profile Management
  PROFILE_VIEW: 'users.profile.view',
  PROFILE_EDIT: 'users.profile.update',
  PROFILE_VIEW_OTHERS: 'users.profile.view.others',
  PROFILE_EDIT_OTHERS: 'users.profile.update.others',
} as const;

// Course Module Permissions
export const COURSE_PERMISSIONS = {
  COURSE_CREATE: 'courses.course.create',
  COURSE_VIEW: 'courses.course.view',
  COURSE_EDIT: 'courses.course.update',
  COURSE_DELETE: 'courses.course.delete',
  COURSE_LIST: 'courses.course.list',
  COURSE_ENROLL: 'courses.course.enroll',
  COURSE_PUBLISH: 'courses.course.publish',

  // Content Management
  CONTENT_CREATE: 'courses.content.create',
  CONTENT_VIEW: 'courses.content.view',
  CONTENT_EDIT: 'courses.content.update',
  CONTENT_DELETE: 'courses.content.delete',
} as const;

// Assessment Module Permissions (Assignment only - Quiz and Practicum removed)
// Note: Assignment Create/Update/Delete are handled via Course → Content permissions
export const ASSESSMENT_PERMISSIONS = {
  ASSIGNMENT_VIEW: 'assessments.assignment.view',
  ASSIGNMENT_SUBMIT: 'assessments.assignment.submit',
  ASSIGNMENT_GRADE: 'assessments.assignment.grade',
  ASSIGNMENT_LIST: 'assessments.assignment.list',
} as const;


// Organization Module Permissions
export const ORGANIZATION_PERMISSIONS = {
  ORGANIZATION_VIEW: 'organizations.organization.view',
  ORGANIZATION_CREATE: 'organizations.organization.create',
  ORGANIZATION_EDIT: 'organizations.organization.update',
  ORGANIZATION_DELETE: 'organizations.organization.delete',
  ORGANIZATION_SETTINGS_VIEW: 'organizations.organization.settings.view',
  ORGANIZATION_SETTINGS_EDIT: 'organizations.organization.settings.update',
} as const;

// Resource Module Permissions
export const RESOURCE_PERMISSIONS = {
  RESOURCE_CREATE: 'resources.resource.create',
  RESOURCE_VIEW: 'resources.resource.view',
  RESOURCE_EDIT: 'resources.resource.update',
  RESOURCE_DELETE: 'resources.resource.delete',
  RESOURCE_LIST: 'resources.resource.list',
} as const;


// Assessment Module Permissions (Assessment entity - singular sub-module)
export const EXAM_PERMISSIONS = {
  EXAM_CREATE: 'assessments.assessment.create',
  EXAM_VIEW: 'assessments.assessment.view',
  EXAM_UPDATE: 'assessments.assessment.update',
  EXAM_DELETE: 'assessments.assessment.delete',
  EXAM_LIST: 'assessments.assessment.list',
  EXAM_TAKE: 'assessments.assessment.take',
  EXAM_GRADE: 'assessments.assessment.grade',
} as const;

// Dashboard Module Permissions
export const DASHBOARD_PERMISSIONS = {
  DASHBOARD_SUPERADMIN_VIEW: 'dashboard.superadmin.view',
  DASHBOARD_ADMIN_VIEW: 'dashboard.admin.view',
  DASHBOARD_INSTRUCTOR_VIEW: 'dashboard.instructor.view',
  DASHBOARD_COACH_VIEW: 'dashboard.coach.view',
  DASHBOARD_LEARNER_VIEW: 'dashboard.learner.view',
} as const;

// Reports Module Permissions
export const REPORT_PERMISSIONS = {
  REPORT_VIEW: 'reports.report.view',
  REPORT_CREATE: 'reports.report.create',
  REPORT_DELETE: 'reports.report.delete',
} as const;

// RRI Module Permissions (under Assessments module)
export const RRI_PERMISSIONS = {
  RRI_ASSIGN: 'assessments.rri.assign',
  RRI_UPDATE: 'assessments.rri.update',
  RRI_VIEW: 'assessments.rri.view',
  RRI_TAKE: 'assessments.rri.take',
  RRI_LIST: 'assessments.rri.list',
} as const;

// Events Module Permissions (also used for Sessions/Scheduled Courses)
export const EVENT_PERMISSIONS = {
  EVENT_CREATE: 'events.event.create',
  EVENT_VIEW: 'events.event.view',
  EVENT_EDIT: 'events.event.update',
  EVENT_DELETE: 'events.event.delete',
  EVENT_LIST: 'events.event.list',
  EVENT_REGISTER: 'events.event.register',
} as const;

// Case Management Module Permissions
export const CASE_PERMISSIONS = {
  CASE_VIEW: 'cases.case.view',
  CASE_CREATE: 'cases.case.create',
  CASE_EDIT: 'cases.case.update',
  CASE_DELETE: 'cases.case.delete',
  CASE_LEARNERS_VIEW: 'cases.learners.view',
  CASE_COACHES_VIEW: 'cases.coaches.view',
} as const;

// All permission constants combined
export const PERMISSIONS = {
  ...SYSTEM_PERMISSIONS,
  ...USER_PERMISSIONS,
  ...COURSE_PERMISSIONS,
  ...ASSESSMENT_PERMISSIONS,
  ...ORGANIZATION_PERMISSIONS,
  ...RESOURCE_PERMISSIONS,
  ...EXAM_PERMISSIONS,
  ...DASHBOARD_PERMISSIONS,
  ...REPORT_PERMISSIONS,
  ...RRI_PERMISSIONS,
  ...EVENT_PERMISSIONS,
  ...CASE_PERMISSIONS,
} as const;

// Type for all permission names
export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// Helper to check if a permission is a system permission
export function isSystemPermission(permission: string): boolean {
  return permission.startsWith('system.');
}

// Helper to check if user has superadmin permission
export function isSuperadminPermission(permission: string): boolean {
  return permission === SYSTEM_PERMISSIONS.SUPERADMIN;
}
