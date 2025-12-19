# Permissions by Role - Quick Reference

This document provides a clear summary of which permissions are intended for which roles, based on the codebase analysis.

## Key Permission Categories

### User Account Management (`user.account.*`)
**Intended for:** Admin, Superadmin only

- `user.account.view` - View user accounts (admin function)
- `user.account.create` - Create user accounts
- `user.account.edit` - Edit user accounts
- `user.account.delete` - Delete user accounts
- `user.account.list` - List user accounts

**NOT for:** Learners, Instructors, Coaches

### User Profile Management (`user.profile.*`)
**Intended for:** All authenticated users (for own profile), Admins (for others)

- `user.profile.view` - View own profile (all roles)
- `user.profile.edit` - Edit own profile (all roles)
- `user.profile.view.others` - View other users' profiles (Admin only)
- `user.profile.edit.others` - Edit other users' profiles (Admin only)

### Resource Permissions (`resource.*`, `course.resource.*`)
**Intended for:** Learners, Instructors, Coaches, Admins

- `resource.view` - View global resources (Learners have this)
- `resource.list` - List global resources (Learners have this)
- `course.resource.view` - View course resources (Learners have this)

### Course Permissions (`course.*`)
**Intended for:** All roles (with different levels)

- `course.view` - View courses (Learners have this)
- `course.list` - List courses (Learners have this)
- `course.enroll` - Enroll in courses (Learners have this)
- `course.content.view` - View course content (Learners have this)
- `course.create` - Create courses (Instructors, Admins)
- `course.edit` - Edit courses (Instructors, Admins)
- `course.delete` - Delete courses (Admins only)

## Common Mistakes Fixed

### ❌ Incorrect: Profile Controller
**Before:**
```typescript
@RequirePermissions(
  USER_PERMISSIONS.PROFILE_VIEW,
  USER_PERMISSIONS.PROFILE_EDIT,
  USER_PERMISSIONS.ACCOUNT_VIEW,  // ❌ Wrong - admin only
  COURSE_PERMISSIONS.COURSE_VIEW,
)
```

**After:**
```typescript
@RequirePermissions(
  USER_PERMISSIONS.PROFILE_VIEW,  // ✅ Learners have this
  USER_PERMISSIONS.PROFILE_EDIT,  // ✅ Learners have this
  COURSE_PERMISSIONS.COURSE_VIEW, // ✅ Learners have this
)
```

### ❌ Incorrect: Learner Resources Controller
**Before:**
```typescript
@RequirePermissions(
  RESOURCE_PERMISSIONS.RESOURCE_VIEW,
  COURSE_PERMISSIONS.RESOURCE_VIEW,
  USER_PERMISSIONS.ACCOUNT_VIEW,  // ❌ Wrong - admin only
)
```

**After:**
```typescript
@RequirePermissions(
  RESOURCE_PERMISSIONS.RESOURCE_VIEW,  // ✅ Learners have this
  COURSE_PERMISSIONS.RESOURCE_VIEW,    // ✅ Learners have this
)
```

## Permission Assignment by Role

### Learner Role Permissions
Based on `src/scripts/seed-personas.ts`:

✅ **Course Access:**
- `course.view`
- `course.enroll`
- `course.list`
- `course.content.view`

✅ **Assessment Access:**
- `course.assessment.view`
- `course.assessment.take`

✅ **Resources:**
- `course.resource.view`
- `resource.view`
- `resource.list`

✅ **Profile (Own Only):**
- `user.profile.view`
- `user.profile.edit`

✅ **Dashboard:**
- `dashboard.learner.view`

❌ **NOT Included:**
- `user.account.view` (admin only)
- `user.account.create` (admin only)
- `user.account.edit` (admin only)
- `user.account.delete` (admin only)
- `user.account.list` (admin only)

### Admin Role Permissions
✅ **User Management:**
- `user.account.create`
- `user.account.view`
- `user.account.edit`
- `user.account.delete`
- `user.account.list`
- `user.profile.view`
- `user.profile.edit`
- `user.profile.view.others`
- `user.profile.edit.others`

✅ **All other permissions** (courses, resources, assessments, etc.)

## Best Practices

1. **Profile Endpoints** should use `user.profile.view` and `user.profile.edit`, NOT `user.account.view`
2. **Learner Endpoints** should NOT require `user.account.*` permissions
3. **Resource Endpoints** for learners should use `resource.view` and `course.resource.view`
4. **When in doubt**, check `src/scripts/seed-personas.ts` to see what permissions each role actually has

## Quick Check List

When adding permissions to a controller, ask:
- [ ] Is this endpoint for learners? → Don't use `user.account.*`
- [ ] Is this for viewing/editing own profile? → Use `user.profile.*`, not `user.account.*`
- [ ] Is this for managing other users? → Use `user.account.*` (admin only)
- [ ] Is this for resources? → Use `resource.view` or `course.resource.view`

