# Frontend Roles & Permissions Implementation - Quick Start

This directory contains complete documentation and implementation guides for integrating the backend roles and permissions system into your Next.js frontend application.

## 📚 Documentation Files

### 1. **Main Guide** - `frontend-roles-permissions-guide.md`
   - **Complete implementation guide** with all details
   - Authentication flow and user data structure
   - Permission system architecture
   - Dashboard routing logic
   - Next.js router guards (middleware, components, hooks)
   - TypeScript types and interfaces
   - API error handling
   - Best practices

### 2. **Quick Reference** - `frontend-permissions-quick-reference.md`
   - Dashboard routing priority
   - Common permission checks
   - API error codes
   - Quick implementation snippets

### 3. **TypeScript Types** - `frontend-types.ts`
   - All permission constants
   - User and auth types
   - Dashboard route mappings
   - Ready-to-use TypeScript definitions

### 4. **Implementation Examples** - `frontend-implementation-examples.tsx`
   - Complete code examples for:
     - Permission hooks
     - Permission guard components
     - Dashboard redirect
     - Protected pages and layouts
     - Middleware implementation
     - API client with error handling
     - Navigation menus

## 🚀 Quick Start

### Step 1: Copy Type Definitions
Copy `frontend-types.ts` to your frontend project:
```bash
# In your Next.js frontend project
cp docs/frontend-types.ts types/auth.ts
# or
cp docs/frontend-types.ts lib/types/auth.ts
```

### Step 2: Implement Permission Hook
Copy the `usePermissions` hook from `frontend-implementation-examples.tsx`:
```bash
# Create hooks/usePermissions.ts
# Copy the usePermissions implementation
```

### Step 3: Implement Permission Guard
Copy the `PermissionGuard` component from `frontend-implementation-examples.tsx`:
```bash
# Create components/guards/PermissionGuard.tsx
# Copy the PermissionGuard implementation
```

### Step 4: Set Up Dashboard Routing
Implement dashboard redirect logic (see examples in main guide):
```typescript
// app/page.tsx or app/dashboard/page.tsx
import { DashboardRedirect } from '@/components/DashboardRedirect';

export default function Home() {
  return <DashboardRedirect />;
}
```

### Step 5: Protect Routes
Use `PermissionGuard` in your pages/layouts:
```typescript
// app/admin/users/page.tsx
import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { PERMISSIONS } from '@/types/auth';

export default function AdminUsersPage() {
  return (
    <PermissionGuard requiredPermissions={[PERMISSIONS.USER_ACCOUNT_VIEW]}>
      <div>User Management</div>
    </PermissionGuard>
  );
}
```

## 🔑 Key Concepts

### 1. Dashboard Permissions (Critical for Routing)
Each role has exactly one dashboard permission:
- `dashboard.superadmin.view` → `/dashboard/superadmin`
- `dashboard.admin.view` → `/dashboard/admin`
- `dashboard.instructor.view` → `/dashboard/instructor`
- `dashboard.coach.view` → `/dashboard/coach`
- `dashboard.learner.view` → `/dashboard/learner`

**Check in priority order** (superadmin first, learner last).

### 2. Permission-Based Access Control
- **Check permissions, not roles** (except for dashboard routing)
- **Superadmin bypass**: Users with `system.superadmin` have all permissions
- **Permissions are in login response**: Store them in your auth state

### 3. Permission Naming
Permissions follow pattern: `module.function.action`
- Example: `user.account.create` = User module, Account function, Create action
- Example: `course.content.view` = Course module, Content function, View action

## 📋 Implementation Checklist

- [ ] Copy TypeScript types to frontend project
- [ ] Implement `usePermissions` hook
- [ ] Implement `PermissionGuard` component
- [ ] Set up dashboard routing logic
- [ ] Implement auth context/provider
- [ ] Add middleware for route protection (optional)
- [ ] Protect pages with `PermissionGuard`
- [ ] Implement conditional rendering based on permissions
- [ ] Set up API client with permission error handling
- [ ] Test all dashboard routes
- [ ] Test permission checks
- [ ] Test superadmin bypass
- [ ] Test unauthorized access handling

## 🔍 Testing

### Test Dashboard Routing
1. Login as each role (superadmin, admin, instructor, coach, learner)
2. Verify redirect to correct dashboard
3. Verify unauthorized users are redirected

### Test Permission Guards
1. Try accessing protected routes without permissions
2. Verify 403/unauthorized handling
3. Verify superadmin can access all routes

### Test Conditional Rendering
1. Check that buttons/features show/hide based on permissions
2. Verify superadmin sees all features

## 📞 API Endpoints

### Authentication
- `POST /auth/login` - Login and get JWT + permissions
- `GET /auth/whoami` - Get current user with permissions
- `POST /auth/logout` - Logout (frontend clears token)

### Permissions
- `GET /api/permissions` - Get all available permissions

## 🎯 Common Use Cases

### Check if user can create courses
```typescript
const { hasPermission } = usePermissions();
if (hasPermission(PERMISSIONS.COURSE_CREATE)) {
  // Show create button
}
```

### Redirect to user's dashboard
```typescript
const { getDashboardRoute } = usePermissions();
const route = getDashboardRoute(); // Returns '/dashboard/admin' etc.
router.push(route);
```

### Protect a page
```typescript
<PermissionGuard requiredPermissions={[PERMISSIONS.USER_ACCOUNT_VIEW]}>
  <UserManagementPage />
</PermissionGuard>
```

### Check if superadmin
```typescript
const { isSuperadmin } = usePermissions();
if (isSuperadmin()) {
  // Show superadmin features
}
```

## ⚠️ Important Notes

1. **Permissions are in login response** - Store them in auth state, not just JWT
2. **One role = one dashboard permission** - Use for routing
3. **Superadmin bypass** - Always check `system.superadmin` first
4. **Use constants** - Import `PERMISSIONS` from types, don't use strings
5. **Handle errors** - 401 = redirect to login, 403 = show unauthorized

## 📖 Full Documentation

For complete details, see:
- **Main Guide**: `frontend-roles-permissions-guide.md`
- **Quick Reference**: `frontend-permissions-quick-reference.md`
- **Examples**: `frontend-implementation-examples.tsx`

## 🐛 Troubleshooting

### User not redirected to dashboard
- Check if permissions array includes a dashboard permission
- Verify `getDashboardRoute()` returns correct route
- Check priority order (superadmin first)

### Permission checks not working
- Verify permissions are stored in auth state after login
- Check if superadmin bypass is implemented
- Verify permission constants match backend

### 403 errors on API calls
- Check if JWT token is included in Authorization header
- Verify user has required permissions
- Check if superadmin bypass is working

## 🔗 Related Backend Files

- `src/common/constants/permissions.constants.ts` - Permission definitions
- `src/common/strategies/jwt.strategy.ts` - JWT validation and user loading
- `src/common/guards/permissions.guard.ts` - Backend permission guard
- `src/modules/auth/dto/login-response.dto.ts` - Login response structure

---

**Need Help?** Refer to the main guide (`frontend-roles-permissions-guide.md`) for detailed explanations and examples.


