# Frontend Permissions Quick Reference

## Dashboard Routing

```typescript
// Priority order (check in this sequence)
1. dashboard.superadmin.view → /dashboard/superadmin
2. dashboard.admin.view → /dashboard/admin
3. dashboard.instructor.view → /dashboard/instructor
4. dashboard.coach.view → /dashboard/coach
5. dashboard.learner.view → /dashboard/learner
```

## Permission Check Pattern

```typescript
// Always check superadmin first
if (permissions.includes('system.superadmin')) {
  return true; // Has all permissions
}

// Then check specific permission
return permissions.includes('required.permission');
```

## Common Permission Checks

### User Management
- `user.account.view` - View users
- `user.account.create` - Create users
- `user.account.edit` - Edit users
- `user.account.delete` - Delete users

### Course Management
- `course.view` - View courses
- `course.create` - Create courses
- `course.edit` - Edit courses
- `course.delete` - Delete courses
- `course.content.create` - Create course content
- `course.content.edit` - Edit course content

### Grading (Instructor)
- `course.grading.view` - View grades
- `course.grading.edit` - Edit grades
- `assessment.assignment.grade` - Grade assignments

### Assessment
- `assessment.quiz.create` - Create quizzes
- `assessment.assignment.create` - Create assignments
- `assessment.assignment.grade` - Grade assignments

## API Error Codes

- `401 Unauthorized` - No token or invalid token → Redirect to login
- `403 Forbidden` - Missing permissions → Show unauthorized page

## Quick Implementation Snippet

```typescript
// Check permission
const { hasPermission } = usePermissions();
if (hasPermission('course.create')) {
  // Show create button
}

// Check dashboard route
const { getDashboardRoute } = usePermissions();
const route = getDashboardRoute(); // Returns '/dashboard/admin' etc.

// Check if superadmin
const { isSuperadmin } = usePermissions();
if (isSuperadmin()) {
  // Show all features
}
```


