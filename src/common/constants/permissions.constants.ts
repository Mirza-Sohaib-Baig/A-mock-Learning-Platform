/**
 * Permission Constants
 *
 * All permission names used throughout the system.
 * This ensures type safety and prevents magic strings.
 */

// System Permissions (Superadmin only)
export const SYSTEM_PERMISSIONS = {
  SUPERADMIN: 'system.superadmin',
  ORGANIZATIONS_ALL: 'system.organizations.*',
  USERS_ALL: 'system.users.*',
  ROLES_ALL: 'system.roles.*',
  SETTINGS_ALL: 'system.settings.*',
} as const;

// User Module Permissions
export const USER_PERMISSIONS = {
  // Account Management
  ACCOUNT_CREATE: 'user.account.create',
  ACCOUNT_VIEW: 'user.account.view',
  ACCOUNT_EDIT: 'user.account.edit',
  ACCOUNT_DELETE: 'user.account.delete',
  ACCOUNT_LIST: 'user.account.list',

  // Role Management
  ROLE_CREATE: 'user.role.create',
  ROLE_VIEW: 'user.role.view',
  ROLE_EDIT: 'user.role.edit',
  ROLE_DELETE: 'user.role.delete',
  ROLE_LIST: 'user.role.list',

  // Profile Management
  PROFILE_VIEW: 'user.profile.view',
  PROFILE_EDIT: 'user.profile.edit',
  PROFILE_VIEW_OTHERS: 'user.profile.view.others',
  PROFILE_EDIT_OTHERS: 'user.profile.edit.others',
} as const;

// Course Module Permissions
export const COURSE_PERMISSIONS = {
  COURSE_CREATE: 'course.create',
  COURSE_VIEW: 'course.view',
  COURSE_EDIT: 'course.edit',
  COURSE_DELETE: 'course.delete',
  COURSE_LIST: 'course.list',
  COURSE_ENROLL: 'course.enroll',
  COURSE_PUBLISH: 'course.publish',

  // Content Management
  CONTENT_CREATE: 'course.content.create',
  CONTENT_VIEW: 'course.content.view',
  CONTENT_EDIT: 'course.content.edit',
  CONTENT_DELETE: 'course.content.delete',

  // Resources
  RESOURCE_CREATE: 'course.resource.create',
  RESOURCE_VIEW: 'course.resource.view',
  RESOURCE_EDIT: 'course.resource.edit',
  RESOURCE_DELETE: 'course.resource.delete',

  // Assessment
  ASSESSMENT_CREATE: 'course.assessment.create',
  ASSESSMENT_VIEW: 'course.assessment.view',
  ASSESSMENT_EDIT: 'course.assessment.edit',
  ASSESSMENT_DELETE: 'course.assessment.delete',
  ASSESSMENT_TAKE: 'course.assessment.take',
  ASSESSMENT_GRADE: 'course.assessment.grade',

  // Grading
  GRADING_VIEW: 'course.grading.view',
  GRADING_EDIT: 'course.grading.edit',

  // Pricing
  PRICING_VIEW: 'course.pricing.view',
  PRICING_EDIT: 'course.pricing.edit',
} as const;

// Assessment Module Permissions
export const ASSESSMENT_PERMISSIONS = {
  QUIZ_CREATE: 'assessment.quiz.create',
  QUIZ_VIEW: 'assessment.quiz.view',
  QUIZ_EDIT: 'assessment.quiz.edit',
  QUIZ_DELETE: 'assessment.quiz.delete',
  QUIZ_TAKE: 'assessment.quiz.take',

  ASSIGNMENT_CREATE: 'assessment.assignment.create',
  ASSIGNMENT_VIEW: 'assessment.assignment.view',
  ASSIGNMENT_EDIT: 'assessment.assignment.edit',
  ASSIGNMENT_DELETE: 'assessment.assignment.delete',
  ASSIGNMENT_SUBMIT: 'assessment.assignment.submit',
  ASSIGNMENT_GRADE: 'assessment.assignment.grade',

  PRACTICUM_CREATE: 'assessment.practicum.create',
  PRACTICUM_VIEW: 'assessment.practicum.view',
  PRACTICUM_EDIT: 'assessment.practicum.edit',
  PRACTICUM_DELETE: 'assessment.practicum.delete',
} as const;

// Learner Module Permissions
export const LEARNER_PERMISSIONS = {
  LEARNER_VIEW: 'learner.view',
  LEARNER_PROGRESS_VIEW: 'learner.progress.view',
  LEARNER_PROGRESS_EDIT: 'learner.progress.edit',
} as const;

// Coaching Module Permissions
export const COACHING_PERMISSIONS = {
  COACHING_VIEW: 'coaching.view',
  COACHING_CREATE: 'coaching.create',
  COACHING_EDIT: 'coaching.edit',
  COACHING_DELETE: 'coaching.delete',
} as const;

// Organization Module Permissions
export const ORGANIZATION_PERMISSIONS = {
  ORGANIZATION_VIEW: 'organization.view',
  ORGANIZATION_CREATE: 'organization.create',
  ORGANIZATION_EDIT: 'organization.edit',
  ORGANIZATION_DELETE: 'organization.delete',
  ORGANIZATION_SETTINGS_VIEW: 'organization.settings.view',
  ORGANIZATION_SETTINGS_EDIT: 'organization.settings.edit',
} as const;

// Resource Module Permissions
export const RESOURCE_PERMISSIONS = {
  RESOURCE_CREATE: 'resource.create',
  RESOURCE_VIEW: 'resource.view',
  RESOURCE_EDIT: 'resource.edit',
  RESOURCE_DELETE: 'resource.delete',
  RESOURCE_LIST: 'resource.list',
} as const;

// Question Library Permissions
export const QUESTION_PERMISSIONS = {
  QUESTION_CREATE: 'question.create',
  QUESTION_VIEW: 'question.view',
  QUESTION_EDIT: 'question.edit',
  QUESTION_DELETE: 'question.delete',
  QUESTION_LIST: 'question.list',
} as const;

// AI Module Permissions
export const AI_PERMISSIONS = {
  AI_GENERATE: 'ai.generate',
  AI_VIEW: 'ai.view',
  AI_LIST: 'ai.list',
} as const;

// Assessment Module Permissions (formerly Exam)
export const EXAM_PERMISSIONS = {
  EXAM_CREATE: 'assessment.create',
  EXAM_VIEW: 'assessment.view',
  EXAM_EDIT: 'assessment.edit',
  EXAM_DELETE: 'assessment.delete',
  EXAM_LIST: 'assessment.list',
  EXAM_TAKE: 'assessment.take',
  EXAM_GRADE: 'assessment.grade',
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
  REPORT_VIEW: 'report.view',
  REPORT_CREATE: 'report.create',
  REPORT_DELETE: 'report.delete',
} as const;

// RRI Module Permissions
export const RRI_PERMISSIONS = {
  RRI_ASSIGN: 'rri.assign',
  RRI_UPDATE: 'rri.update',
  RRI_VIEW: 'rri.view',
  RRI_TAKE: 'rri.take',
  RRI_LIST: 'rri.list',
} as const;

// Events Module Permissions (also used for Sessions/Scheduled Courses)
export const EVENT_PERMISSIONS = {
  EVENT_CREATE: 'event.create',
  EVENT_VIEW: 'event.view',
  EVENT_EDIT: 'event.edit',
  EVENT_DELETE: 'event.delete',
  EVENT_LIST: 'event.list',
  EVENT_REGISTER: 'event.register',
} as const;

// Case Management Module Permissions
export const CASE_PERMISSIONS = {
  CASE_VIEW: 'case.view',
  CASE_CREATE: 'case.create',
  CASE_EDIT: 'case.edit',
  CASE_DELETE: 'case.delete',
  CASE_LEARNERS_VIEW: 'case.learners.view',
  CASE_COACHES_VIEW: 'case.coaches.view',
} as const;

// All permission constants combined
export const PERMISSIONS = {
  ...SYSTEM_PERMISSIONS,
  ...USER_PERMISSIONS,
  ...COURSE_PERMISSIONS,
  ...ASSESSMENT_PERMISSIONS,
  ...LEARNER_PERMISSIONS,
  ...COACHING_PERMISSIONS,
  ...ORGANIZATION_PERMISSIONS,
  ...RESOURCE_PERMISSIONS,
  ...QUESTION_PERMISSIONS,
  ...AI_PERMISSIONS,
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
