# Permission Conflicts System

This document describes the permission conflict validation system that ensures conflicting permissions are never assigned together based on personas and system rules.

## Overview

The permission conflicts system prevents incompatible permissions from being assigned to the same role. This ensures:

1. **Persona Integrity**: Permissions assigned to a role must be compatible with its persona (admin, instructor, coach, learner)
2. **System Security**: System-level permissions are restricted to superadmin
3. **Dashboard Exclusivity**: Only one dashboard permission can be assigned per role
4. **Base Role Binding**: All permissions must be compatible with the base role's persona

## Conflict Rules

### 1. System Permissions
**Restricted to:** Superadmin only

- `system.superadmin`
- `system.organizations.*`
- `system.users.*`
- `system.roles.*`
- `system.settings.*`

### 2. Dashboard Permissions
**Rule:** Mutually exclusive - only one dashboard permission per role

- `dashboard.superadmin.view`
- `dashboard.admin.view`
- `dashboard.instructor.view`
- `dashboard.coach.view`
- `dashboard.learner.view`

### 3. Admin-Only Permissions
**Restricted to:** Admin persona only

**Account Management:**
- `user.account.create`
- `user.account.view`
- `user.account.edit`
- `user.account.delete`
- `user.account.list`

**Role Management:**
- `user.role.create`
- `user.role.edit`
- `user.role.delete`

### 4. Persona-Specific Conflicts

#### Admin Persona
**Cannot have:**
- Learner-specific permissions (`course.enroll`, `assessment.take`)
- Other dashboard views (except `dashboard.admin.view`)
- System permissions (except if also superadmin)

**Can have:**
- All user management permissions
- All course management permissions
- All resource management permissions
- Organization settings

#### Instructor Persona
**Cannot have:**
- Admin-only permissions (account management, role management)
- Learner-specific permissions (`course.enroll`, `assessment.take`)
- Learner management permissions
- Other dashboard views (except `dashboard.instructor.view`)

**Can have:**
- Course creation and editing
- Content management
- Assessment creation and grading
- Profile management (own)

#### Coach Persona
**Cannot have:**
- Admin-only permissions
- Course/content creation/editing
- Learner-specific permissions (`course.enroll`, `assessment.take`)
- Other dashboard views (except `dashboard.coach.view`)

**Can have:**
- Learner management and progress tracking
- Course viewing (read-only)
- Assessment viewing and grading
- Coaching session management
- Profile management (own)

#### Learner Persona
**Cannot have:**
- Admin-only permissions
- Course/content creation/editing
- Assessment creation/editing/grading
- Learner management permissions
- Coaching permissions
- Other dashboard views (except `dashboard.learner.view`)

**Can have:**
- Course viewing and enrollment
- Content viewing
- Assessment taking
- Profile management (own)
- Resource viewing

## Implementation

### Validation Utility

The validation is implemented in `src/common/utils/permission-conflicts.util.ts`:

```typescript
import { validatePermissionsForPersona } from '../common/utils/permission-conflicts.util';

const validation = validatePermissionsForPersona(
  permissionNames,
  persona
);

if (!validation.isValid) {
  throw new BadRequestException(
    `Permission conflicts: ${validation.errors.join('; ')}`
  );
}
```

### Role Service Integration

The `RolesService` automatically validates permissions when:

1. **Creating a role** - Validates permissions against the base role's persona
2. **Updating a role** - Validates permissions against the current persona

### Base Role Binding

When a role has a `baseRoleId`:

1. The persona is automatically inherited from the base role
2. All permissions must be compatible with that persona
3. The persona cannot be changed independently of the base role

## API Behavior

### Creating a Role

```typescript
POST /api/roles
{
  "name": "Custom Admin Role",
  "baseRoleId": "admin-role-uuid",  // Inherits 'admin' persona
  "permissions": {
    "User": {
      "Account": { "View": true, "Edit": true }  // ✅ Allowed for admin
    }
  }
}
```

**If conflicting permissions are provided:**
```json
{
  "code": 400,
  "message": "Permission conflicts detected: Permission 'course.enroll' conflicts with persona 'admin'"
}
```

### Updating a Role

```typescript
PUT /api/roles/:id
{
  "baseRoleId": "learner-role-uuid",  // Changes persona to 'learner'
  "permissions": {
    "User": {
      "Account": { "View": true }  // ❌ Will fail - admin permission for learner persona
    }
  }
}
```

## Examples

### ✅ Valid Role Configurations

**Admin Role:**
```json
{
  "persona": "admin",
  "permissions": [
    "user.account.view",
    "user.account.edit",
    "course.create",
    "dashboard.admin.view"
  ]
}
```

**Learner Role:**
```json
{
  "persona": "learner",
  "permissions": [
    "course.view",
    "course.enroll",
    "assessment.take",
    "dashboard.learner.view"
  ]
}
```

### ❌ Invalid Role Configurations

**Learner with Admin Permissions:**
```json
{
  "persona": "learner",
  "permissions": [
    "user.account.view",  // ❌ Conflict: Admin-only permission
    "course.enroll"
  ]
}
```

**Multiple Dashboard Permissions:**
```json
{
  "persona": "instructor",
  "permissions": [
    "dashboard.instructor.view",
    "dashboard.learner.view"  // ❌ Conflict: Multiple dashboards
  ]
}
```

**Instructor with Learner Permissions:**
```json
{
  "persona": "instructor",
  "permissions": [
    "course.create",
    "course.enroll"  // ❌ Conflict: Learner-specific permission
  ]
}
```

## Testing

To test the conflict validation:

1. Try creating a learner role with admin permissions
2. Try assigning multiple dashboard permissions
3. Try assigning system permissions to non-superadmin roles
4. Try assigning learner permissions to admin roles

All should return `400 Bad Request` with descriptive error messages.

## Related Files

- **Validation Utility**: `src/common/utils/permission-conflicts.util.ts`
- **Roles Service**: `src/modules/roles/services/roles.service.ts`
- **Permission Constants**: `src/common/constants/permissions.constants.ts`
- **Base Role Permissions**: `docs/base-role-permissions-matrix.md`

