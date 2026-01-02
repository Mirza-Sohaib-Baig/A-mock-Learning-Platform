# Base Role Permissions Matrix

This document provides a comprehensive layout of all permissions granted to each base role in the system. These roles are defined as system roles (global personas) and serve as the foundation for the permission system.

## Overview

The system has **5 base roles** (personas):

1. **Superadmin** - System-wide unrestricted access
2. **Admin** - Organization administrator with full access within organization
3. **Instructor** - Course instructor with content and assessment management
4. **Coach** - Learner support and progress tracking
5. **Learner** - Basic access to courses, content, and assessments

> **Note**: These permissions are defined in `src/scripts/seed-personas.ts` and are seeded when the system is initialized.

---

## 1. Superadmin

**Description**: System superadmin with full access to all resources across all organizations.

**Special Permission**:

- `system.superadmin` - Bypasses all permission checks (has implicit access to everything)

**Dashboard Permission**:

- `dashboard.superadmin.view` → Routes to `/dashboard/superadmin`

**Note**: The superadmin role only has the `system.superadmin` permission. This single permission grants access to all system features and bypasses all permission checks.

---

## 2. Admin

**Description**: Organizational administrator with full access within their organization.

**Total Permissions**: ~40 permissions

### User Management

- `user.account.create` - Create user accounts
- `user.account.view` - View user accounts
- `user.account.edit` - Edit user accounts
- `user.account.delete` - Delete user accounts
- `user.account.list` - List user accounts
- `user.profile.view` - View user profiles
- `user.profile.edit` - Edit user profiles
- `user.profile.view.others` - View other users' profiles
- `user.profile.edit.others` - Edit other users' profiles

### Role Management

- `user.role.create` - Create custom roles
- `user.role.view` - View roles
- `user.role.edit` - Edit roles
- `user.role.list` - List roles

### Course Management

- `course.create` - Create courses
- `course.view` - View courses
- `course.edit` - Edit courses
- `course.delete` - Delete courses
- `course.list` - List courses
- `course.publish` - Publish courses

### Course Content Management

- `course.content.create` - Create course content
- `course.content.view` - View course content
- `course.content.edit` - Edit course content
- `course.content.delete` - Delete course content

### Course Resources

- `course.resource.create` - Create course resources
- `course.resource.view` - View course resources
- `course.resource.edit` - Edit course resources
- `course.resource.delete` - Delete course resources

### Course Assessments

- `course.assessment.create` - Create course assessments
- `course.assessment.view` - View course assessments
- `course.assessment.edit` - Edit course assessments
- `course.assessment.delete` - Delete course assessments

### Grading

- `course.grading.view` - View grades
- `course.grading.edit` - Edit grades

### Pricing

- `course.pricing.view` - View course pricing
- `course.pricing.edit` - Edit course pricing

### Organization Management

**Note**: Organization permissions are only available to superadmin. Admin role does not have organization management permissions.

### Resources (Global)

- `resource.create` - Create resources
- `resource.view` - View resources
- `resource.edit` - Edit resources
- `resource.delete` - Delete resources
- `resource.list` - List resources

### Assessments (formerly Exams)

- `assessment.create` - Create assessments
- `assessment.view` - View assessments
- `assessment.edit` - Edit assessments
- `assessment.delete` - Delete assessments
- `assessment.list` - List assessments
- `assessment.grade` - Grade assessments

### Reports

- `report.view` - View reports (own organization only)
- `report.create` - Generate/create reports
- `report.delete` - Delete reports

### RRI (Resilience Quotient)

- `rri.view` - View RRI assessments (for assigned organizations)
- `rri.take` - Take RRI assessments (for assigned organizations)

### Dashboard

- `dashboard.admin.view` → Routes to `/dashboard/admin`

---

## 3. Instructor

**Description**: Course instructor with content and assessment management permissions.

**Total Permissions**: ~30 permissions

### Course Management

- `course.create` - Create courses
- `course.view` - View courses
- `course.edit` - Edit courses
- `course.list` - List courses

### Course Content Management

- `course.content.create` - Create course content
- `course.content.view` - View course content
- `course.content.edit` - Edit course content
- `course.content.delete` - Delete course content

### Course Assessments

- `course.assessment.create` - Create course assessments
- `course.assessment.view` - View course assessments
- `course.assessment.edit` - Edit course assessments
- `course.assessment.delete` - Delete course assessments
- `course.assessment.grade` - Grade course assessments

### Course Resources

- `course.resource.create` - Create course resources
- `course.resource.view` - View course resources
- `course.resource.edit` - Edit course resources
- `course.resource.delete` - Delete course resources

### Grading

- `course.grading.view` - View grades
- `course.grading.edit` - Edit grades

### Assessment Module

- `assessment.quiz.create` - Create quizzes
- `assessment.quiz.view` - View quizzes
- `assessment.quiz.edit` - Edit quizzes
- `assessment.quiz.delete` - Delete quizzes
- `assessment.assignment.create` - Create assignments
- `assessment.assignment.view` - View assignments
- `assessment.assignment.edit` - Edit assignments
- `assessment.assignment.delete` - Delete assignments
- `assessment.assignment.grade` - Grade assignments
- `assessment.practicum.create` - Create practicums
- `assessment.practicum.view` - View practicums
- `assessment.practicum.edit` - Edit practicums
- `assessment.practicum.delete` - Delete practicums

### Assessments (formerly Exams)

- `assessment.create` - Create assessments
- `assessment.view` - View assessments
- `assessment.edit` - Edit assessments
- `assessment.list` - List assessments
- `assessment.grade` - Grade assessments

### Profile

- `user.profile.view` - View own profile
- `user.profile.edit` - Edit own profile

### Dashboard

- `dashboard.instructor.view` → Routes to `/dashboard/instructor`

---

## 4. Coach

**Description**: Coach with learner support and progress tracking permissions.

**Total Permissions**: ~20 permissions

### Learner Management

- `learner.view` - View learners
- `learner.progress.view` - View learner progress
- `learner.progress.edit` - Edit learner progress

### Course Access (Read-Only)

- `course.view` - View courses
- `course.list` - List courses
- `course.content.view` - View course content

### Assessment Viewing and Grading

- `course.assessment.view` - View course assessments
- `course.assessment.grade` - Grade course assessments
- `course.grading.view` - View grades
- `course.grading.edit` - Edit grades

### Coaching

- `coaching.view` - View coaching sessions
- `coaching.create` - Create coaching sessions
- `coaching.edit` - Edit coaching sessions
- `coaching.delete` - Delete coaching sessions

### Assessment Module (Viewing and Grading)

- `assessment.quiz.view` - View quizzes
- `assessment.assignment.view` - View assignments
- `assessment.assignment.grade` - Grade assignments
- `assessment.practicum.view` - View practicums

### Assessments (formerly Exams)

- `assessment.view` - View assessments
- `assessment.list` - List assessments
- `assessment.grade` - Grade assessments

### Profile

- `user.profile.view` - View own profile
- `user.profile.edit` - Edit own profile

### Dashboard

- `dashboard.coach.view` → Routes to `/dashboard/coach`

---

## 5. Learner

**Description**: Learner with access to courses, content, and assessments.

**Total Permissions**: ~20 permissions

### Course Access

- `course.view` - View courses
- `course.enroll` - Enroll in courses
- `course.list` - List courses

### Content Access

- `course.content.view` - View course content

### Assessment Access

- `course.assessment.view` - View course assessments
- `course.assessment.take` - Take course assessments

### Resources

- `course.resource.view` - View course resources
- `resource.view` - View global resources
- `resource.list` - List global resources

### Assessment Module

- `assessment.quiz.view` - View quizzes
- `assessment.quiz.take` - Take quizzes
- `assessment.assignment.view` - View assignments
- `assessment.assignment.submit` - Submit assignments
- `assessment.practicum.view` - View practicums

### Assessments (formerly Exams)

- `assessment.view` - View assessments
- `assessment.list` - List assessments
- `assessment.take` - Take assessments

### Profile (Own Profile Only)

- `user.profile.view` - View own profile
- `user.profile.edit` - Edit own profile

### Dashboard

- `dashboard.learner.view` → Routes to `/dashboard/learner`

---

## Permission Categories Summary

### By Module

| Module                 | Superadmin | Admin            | Instructor           | Coach            | Learner        |
| ---------------------- | ---------- | ---------------- | -------------------- | ---------------- | -------------- |
| **System**             | ✅ All     | ❌               | ❌                   | ❌               | ❌             |
| **User Management**    | ✅ All     | ✅ Full          | ❌                   | ❌               | ❌             |
| **Role Management**    | ✅ All     | ✅ Full          | ❌                   | ❌               | ❌             |
| **Course Management**  | ✅ All     | ✅ Full          | ✅ Create/Edit       | ❌               | ✅ View/Enroll |
| **Course Content**     | ✅ All     | ✅ Full          | ✅ Full              | ✅ View          | ✅ View        |
| **Course Resources**   | ✅ All     | ✅ Full          | ✅ Full              | ❌               | ✅ View        |
| **Course Assessments** | ✅ All     | ✅ Full          | ✅ Full              | ✅ View/Grade    | ✅ View/Take   |
| **Grading**            | ✅ All     | ✅ Full          | ✅ Full              | ✅ Full          | ❌             |
| **Pricing**            | ✅ All     | ✅ Full          | ❌                   | ❌               | ❌             |
| **Organization**       | ✅ All     | ✅ View/Settings | ❌                   | ❌               | ❌             |
| **Resources (Global)** | ✅ All     | ✅ Full          | ❌                   | ❌               | ✅ View        |
| **Assessment Module**  | ✅ All     | ❌               | ✅ Full              | ✅ View/Grade    | ✅ View/Take   |
| **Assessments**        | ✅ All     | ✅ Full          | ✅ Create/Edit/Grade | ✅ View/Grade    | ✅ View/Take   |
| **Reports**            | ✅ All     | ✅ Own Org       | ❌                   | ❌               | ❌             |
| **RRI**                | ✅ All     | ✅ View/Take     | ❌                   | ❌               | ✅ View/Take   |
| **Learner Management** | ✅ All     | ❌               | ❌                   | ✅ View/Progress | ❌             |
| **Coaching**           | ✅ All     | ❌               | ❌                   | ✅ Full          | ❌             |

### By Action Type

| Action          | Superadmin | Admin      | Instructor                   | Coach                | Learner                  |
| --------------- | ---------- | ---------- | ---------------------------- | -------------------- | ------------------------ |
| **Create**      | ✅ All     | ✅ Most    | ✅ Course/Content/Assessment | ✅ Coaching          | ❌                       |
| **View**        | ✅ All     | ✅ All     | ✅ All Assigned              | ✅ All Assigned      | ✅ Own/Courses           |
| **Edit**        | ✅ All     | ✅ Most    | ✅ Course/Content/Assessment | ✅ Progress/Grading  | ✅ Own Profile           |
| **Delete**      | ✅ All     | ✅ Most    | ✅ Content/Assessment        | ✅ Coaching          | ❌                       |
| **Grade**       | ✅ All     | ✅ Grading | ✅ Assessments         | ✅ Assessments | ❌                       |
| **Take/Submit** | ✅ All     | ✅ RRI     | ❌                           | ❌                   | ✅ Assessments/RRI |
| **Assign**      | ✅ All     | ❌         | ❌                           | ❌                   | ❌                       |

---

## Key Differences Between Roles

### Admin vs Instructor

- **Admin** can manage users and roles (organization settings are superadmin-only)
- **Instructor** focuses on course content and assessments only
- **Admin** can delete courses; **Instructor** cannot
- **Admin** can manage pricing; **Instructor** cannot

### Instructor vs Coach

- **Instructor** can create and edit course content
- **Coach** can only view course content
- **Instructor** can create assessments; **Coach** can only view and grade
- **Coach** has learner progress management; **Instructor** does not
- **Coach** has coaching session management; **Instructor** does not

### Coach vs Learner

- **Coach** can view and grade assessments
- **Learner** can only take/submit assessments
- **Coach** can view learner progress; **Learner** cannot
- **Coach** can manage coaching sessions; **Learner** cannot

---

## Permission Inheritance

Users can have:

1. **Base role permissions** - From their assigned persona role (admin, instructor, coach, learner)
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
- **Role Seeding**: `src/scripts/seed-personas.ts`
- **Role Entity**: `src/modules/roles/entities/role.entity.ts`
- **Permission Entity**: `src/modules/permissions/entities/permission.entity.ts`

---

## Notes

- All base roles are **global system roles** (`organizationId: null`)
- All base roles are marked as **system roles** (`isSystemRole: true`)
- Base roles serve as **personas** that can be extended by organization-specific custom roles
- Permissions are checked at the API level using guards
- Frontend should check permissions before showing/hiding UI elements

---

**Last Updated**: Based on `src/scripts/seed-personas.ts` implementation
