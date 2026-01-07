# Base Role Permissions Matrix

This document provides a comprehensive layout of all permissions granted to each base role in the system. These roles are defined as system roles (global personas) and serve as the foundation for the permission system.

## Overview

The system has **5 base roles** (personas):

1. **Superadmin** - System-wide unrestricted access
2. **Admin** (Organizational Admin) - Organization administrator with full access within organization
3. **Instructor** - Course instructor with content and assessment management
4. **Coach** - Learner support and progress tracking
5. **Learner** - Basic access to courses, content, and assessments

> **Note**: These permissions are defined in `src/scripts/seed-personas.ts` and `src/scripts/reset-and-seed-database.ts` and are seeded when the system is initialized.

---

## 1. Superadmin

**Description**: System superadmin with full access to all resources across all organizations.

**Special Permission**:

- `system.superadmin` - Bypasses all permission checks (has implicit access to everything)

**Dashboard Permission**:

- `dashboard.superadmin.view` → Routes to `/dashboard/superadmin`

**Note**: The superadmin role has the `system.superadmin` permission which grants access to all system features and bypasses all permission checks.

---

## 2. Admin (Organizational Admin)

**Description**: Organizational administrator with full access within their organization. **No platform-level authority** and **no Super Admin privileges**.

**Total Permissions**: ~35 permissions

### Users Module

#### Account (Sub-module)

- `users.account.create` - Create user accounts
- `users.account.view` - View user accounts
- `users.account.update` - Update user accounts
- `users.account.delete` - Delete user accounts
- `users.account.list` - List user accounts

#### Roles (Sub-module)

- `users.roles.create` - Create custom roles
- `users.roles.view` - View roles
- `users.roles.update` - Update roles
- `users.roles.delete` - Delete roles
- `users.roles.list` - List roles

**Note**: Organizational Admin has **NO Profile permissions**. Profile module must not be referenced in any Organizational Admin flows, UI, APIs, or permission mappings.

### Courses Module

#### Course (Sub-module - singular)

- `courses.course.create` - Create courses
- `courses.course.view` - View courses
- `courses.course.update` - Update courses
- `courses.course.delete` - Delete courses
- `courses.course.list` - List courses
- `courses.course.publish` - Publish courses

#### Content (Sub-module)

- `courses.content.create` - Create course content
- `courses.content.view` - View course content
- `courses.content.update` - Update course content
- `courses.content.delete` - Delete course content

**Note**: Quiz and Assignment creation is handled **only** through Content permissions.

### Resources Module (Parent)

#### Resource (Sub-module)

- `resources.resource.create` - Create resources
- `resources.resource.view` - View resources
- `resources.resource.update` - Update resources
- `resources.resource.delete` - Delete resources
- `resources.resource.list` - List resources

### Assessments Module (Parent)

#### Assessment (Sub-module - singular)

- `assessments.assessment.create` - Create assessments
- `assessments.assessment.view` - View assessments
- `assessments.assessment.update` - Update assessments
- `assessments.assessment.delete` - Delete assessments
- `assessments.assessment.list` - List assessments
- `assessments.assessment.grade` - Grade assessments

#### Assignments (Sub-module - grading only)

- `assessments.assignment.list` - List assignments
- `assessments.assignment.view` - View assignments
- `assessments.assignment.grade` - Grade assignments

**Note**: Assignment creation is handled via Course → Content.

**Note**: Organizational Admin has **NO RRI permissions**. RRI permissions (Assign, Update, View, List) are **Super Admin only**.

### Cases Module

#### Case (Sub-module)

- `cases.case.create` - Create cases
- `cases.case.view` - View cases
- `cases.case.update` - Update cases
- `cases.case.delete` - Delete cases

#### Lookup Permissions

- `cases.learners.view` - View learners (for dropdowns)
- `cases.coaches.view` - View coaches (for dropdowns)

### Events Module

#### Event (Sub-module)

- `events.event.create` - Create events
- `events.event.view` - View events
- `events.event.update` - Update events
- `events.event.delete` - Delete events
- `events.event.list` - List events
- `events.event.register` - Register for events

### Reports Module

#### Report (Sub-module)

- `reports.report.view` - View reports
- `reports.report.create` - Create reports
- `reports.report.delete` - Delete reports

### Dashboard

- `dashboard.admin.view` → Routes to `/dashboard/admin`

**Removed/Deprecated**: Profile, RRI, Coaching, Learner standalone, Pricing, Question Library, System (except superadmin), AI

---

## 3. Instructor

**Description**: Course instructor with content and assessment management permissions. No administrative or organizational control.

**Total Permissions**: ~30 permissions

### Profile Module

#### Profile (Sub-module)

- `users.profile.view` - View own profile
- `users.profile.update` - Update own profile

**Note**: Instructor can edit and view their own profile only.

### Users Module

- **Account**: No permissions
- **Roles**: No permissions

### Courses Module

#### Course

- `courses.course.create` - Create courses
- `courses.course.view` - View courses
- `courses.course.update` - Update courses
- `courses.course.delete` - Delete courses
- `courses.course.list` - List courses
- `courses.course.publish` - Publish courses

#### Content

- `courses.content.create` - Create course content
- `courses.content.view` - View course content
- `courses.content.update` - Update course content
- `courses.content.delete` - Delete course content

### Resources Module

#### Resource

- `resources.resource.create` - Create resources
- `resources.resource.view` - View resources
- `resources.resource.update` - Update resources
- `resources.resource.delete` - Delete resources
- `resources.resource.list` - List resources

### Assessments Module

#### Assessment

- `assessments.assessment.create` - Create assessments
- `assessments.assessment.view` - View assessments
- `assessments.assessment.update` - Update assessments
- `assessments.assessment.delete` - Delete assessments
- `assessments.assessment.list` - List assessments
- `assessments.assessment.grade` - Grade assessments

#### Assignments (Grading)

- `assessments.assignment.list` - List assignments
- `assessments.assignment.view` - View assignments
- `assessments.assignment.grade` - Grade assignments

**Note**: Instructor has **NO RRI permissions**.

### Cases Module

#### Case

- `cases.case.create` - Create cases
- `cases.case.view` - View cases
- `cases.case.update` - Update cases
- `cases.case.delete` - Delete cases
- `cases.learners.view` - View learners (for dropdowns)
- `cases.coaches.view` - View coaches (for dropdowns)

### Events Module

#### Event

- `events.event.create` - Create events
- `events.event.view` - View events
- `events.event.update` - Update events
- `events.event.delete` - Delete events
- `events.event.list` - List events
- `events.event.register` - Register for events

### Dashboard

- `dashboard.instructor.view` → Routes to `/dashboard/instructor`

**Removed/Deprecated**: Pricing, Coaching, Learners module, Question Library, RRI, System module, AI permissions

---

## 4. Coach

**Description**: Coach with learner support and progress tracking permissions.

**Total Permissions**: ~20 permissions

### Profile Module

#### Profile (Sub-module)

- `users.profile.view` - View own profile
- `users.profile.update` - Update own profile

### Courses Module (Read-Only)

#### Course

- `courses.course.view` - View courses
- `courses.course.list` - List courses

#### Content

- `courses.content.view` - View course content

### Resources Module

#### Resource

- `resources.resource.view` - View resources
- `resources.resource.list` - List resources

### Assessments Module

#### Assessment

- `assessments.assessment.view` - View assessments
- `assessments.assessment.list` - List assessments
- `assessments.assessment.grade` - Grade assessments

#### Assignments

- `assessments.assignment.view` - View assignments
- `assessments.assignment.grade` - Grade assignments

### Cases Module

#### Case

- `cases.case.create` - Create cases
- `cases.case.view` - View cases
- `cases.case.update` - Update cases
- `cases.case.delete` - Delete cases
- `cases.learners.view` - View learners (for dropdowns)
- `cases.coaches.view` - View coaches (for dropdowns)

### Events Module

#### Event

- `events.event.create` - Create events
- `events.event.view` - View events
- `events.event.update` - Update events
- `events.event.delete` - Delete events
- `events.event.list` - List events

### Dashboard

- `dashboard.coach.view` → Routes to `/dashboard/coach`

**Removed/Deprecated**: Coaching, Learner standalone, Pricing, Question Library, System, AI

---

## 5. Learner

**Description**: Learner with access to courses, content, and assessments. Strictly consumption-based with no administrative capabilities.

**Total Permissions**: ~15 permissions

### Profile Module

#### Profile (Sub-module)

- `users.profile.view` - View own profile
- `users.profile.update` - Update own profile

### Courses Module

#### Course

- `courses.course.view` - View courses
- `courses.course.enroll` - Enroll in courses
- `courses.course.list` - List courses

#### Content

- `courses.content.view` - View course content

### Resources Module

#### Resource

- `resources.resource.view` - View resources
- `resources.resource.list` - List resources

### Assessments Module

#### Assessment

- `assessments.assessment.view` - View assessments
- `assessments.assessment.list` - List assessments
- `assessments.assessment.take` - Take assessments

#### Assignment

- `assessments.assignment.view` - View assignments
- `assessments.assignment.submit` - Submit assignments

**Note**: Practicum and Quiz standalone modules do not exist.

### RRI Module

#### RRI

- `assessments.rri.take` - Take RRI assessments
- `assessments.rri.list` - List RRI assessments

### Events Module

#### Event

- `events.event.view` - View events
- `events.event.list` - List events
- `events.event.register` - Register for events

### Dashboard

- `dashboard.learner.view` → Routes to `/dashboard/learner`

**Explicitly Not Allowed**: Reports, Users, Roles, Pricing, Cases, Resource creation, Coaching, AI permissions, System module

---

## Permission Structure

### Module Hierarchy

- **Parent Modules** (plural): Users, Courses, Assessments, Cases, Events, Resources, Reports, Organizations, Dashboard
- **Sub-modules** (singular): Account, Roles, Profile, Course, Content, Assessment, Assignment, RRI, Case, Event, Resource, Report

### Permission Format

- `{parent_module}.{sub_module}.{action}` - e.g., `users.account.create`, `assessments.assessment.update`
- `{parent_module}.{sub_module}.{action}.{modifier}` - e.g., `users.profile.view.others`

### Actions

- `create` - Create new records
- `view` - View records
- `update` - Update records (replaces "edit" for consistency)
- `delete` - Delete records
- `list` - List records
- `grade` - Grade assessments/assignments
- `take` - Take assessments (learner-specific)
- `submit` - Submit assignments (learner-specific)
- `register` - Register for events (learner-specific)

---

## Fully Removed / Deprecated Modules

The following modules and permission sets **do not exist anywhere in the system**:

- **Coaching Module** - Completely removed
- **Learners Module** (standalone) - Completely removed
- **Pricing Module** - Completely removed
- **Question Library** - Completely removed
- **System Module** (except `system.superadmin`) - Removed
- **AI Permissions / AI Module** - Completely removed

**Removed Sub-modules / Concepts**:

- Profile module for Organizational Admin (module exists system-wide, but Organizational Admin has **no permissions** on Profile)
- Practicum as a standalone module
- Quizzes as a standalone module
- Assignments as a standalone creation module (creation handled via Course → Content)
- Grading as a shared/global module

---

## Permission Inheritance

Users can have:

1. **Base role permissions** - From their assigned persona role (superadmin, admin, instructor, coach, learner)
2. **Custom role permissions** - From organization-specific custom roles
3. **Direct permissions** - Assigned directly to the user

**Effective permissions** = Union of all permissions from roles + direct permissions

**Exception**: Superadmin permission (`system.superadmin`) bypasses all checks and grants implicit access to everything.

---

## Dashboard Routing Priority

When determining which dashboard to show, check permissions in this order:

1. `dashboard.superadmin.view` → `/dashboard/superadmin`
2. `dashboard.admin.view` → `/dashboard/admin`
3. `dashboard.instructor.view` → `/dashboard/instructor`
4. `dashboard.coach.view` → `/dashboard/coach`
5. `dashboard.learner.view` → `/dashboard/learner`

Users with multiple roles will be routed to the highest priority dashboard they have access to.

---

## Related Files

- **Permission Definitions**: `src/common/constants/permissions.constants.ts`
- **Role Seeding**: `src/scripts/seed-personas.ts`, `src/scripts/reset-and-seed-database.ts`
- **Role Entity**: `src/modules/roles/entities/role.entity.ts`
- **Permission Entity**: `src/modules/permissions/entities/permission.entity.ts`
- **Permission Parser**: `src/common/utils/permission-name-parser.util.ts`

---

## Notes

- All base roles are **global system roles** (`organizationId: null`)
- All base roles are marked as **system roles** (`isSystemRole: true`)
- Base roles serve as **personas** that can be extended by organization-specific custom roles
- Permissions are checked at the API level using guards
- Frontend should check permissions before showing/hiding UI elements
- Resources moved from `courses.resource.*` to `resources.resource.*` (parent module)
- Assessments moved from `courses.assessment.*` to `assessments.assessment.*` (parent module)
- All "edit" actions in Assessment permissions are now "update" for consistency

---

**Last Updated**: Based on new permission specification and `src/scripts/reset-and-seed-database.ts` implementation
