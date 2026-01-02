# Frontend Roles & Permissions Implementation Guide

## Table of Contents

1. [Overview](#overview)
2. [Authentication & User Data Structure](#authentication--user-data-structure)
3. [Permission System Architecture](#permission-system-architecture)
4. [Dashboard Routing](#dashboard-routing)
5. [Next.js Router Guards](#nextjs-router-guards)
6. [Permission Checking Utilities](#permission-checking-utilities)
7. [TypeScript Types & Interfaces](#typescript-types--interfaces)
8. [Implementation Examples](#implementation-examples)
9. [API Error Handling](#api-error-handling)
10. [Best Practices](#best-practices)

---

## Overview

The backend uses a **permission-based access control (PBAC)** system where:
- **Roles** are collections of permissions
- **Permissions** are granular access controls (e.g., `course.create`, `user.account.view`)
- **Dashboard permissions** act as flags to determine which dashboard UI to load
- **Superadmin** has the `system.superadmin` permission which bypasses all checks

### Key Principles

1. **One Role = One Dashboard Permission**: Each role has exactly one dashboard permission for frontend routing
2. **Permission-Based**: Check permissions, not role names (except for dashboard routing)
3. **Superadmin Bypass**: Users with `system.superadmin` permission have access to everything
4. **JWT Token Contains Permissions**: All user permissions are included in the JWT token

---

## Authentication & User Data Structure

### Login Response

When a user logs in, the backend returns:

```typescript
interface LoginResponse {
  userId: string;
  username: string;
  email: string;
  image: string | null;
  access_token: string; // JWT token
  roles: string[]; // e.g., ['admin', 'instructor']
  permissions: string[]; // e.g., ['dashboard.admin.view', 'course.create', ...]
}
```

### JWT Token Payload

The JWT token contains:

```typescript
interface JWTPayload {
  email: string;
  sub: string; // userId
  username: string;
  roles: string[];
  iat: number; // Issued at timestamp
  exp: number; // Expiration timestamp
}
```

**Note**: The `permissions` array is NOT in the JWT payload itself, but is returned in the login response and should be stored in your frontend state.

### User Object (from `/auth/whoami`)

After authentication, you can call `/auth/whoami` to get the full user object:

```typescript
interface User {
  userId: string;
  email: string;
  username: string;
  roles: string[];
  permissions: string[]; // All effective permissions from roles
  userOrganizations: Array<{
    organizationId: string;
    organizationName: string;
    isAdmin: boolean;
    role: string | null;
    status: string | null;
  }>;
}
```

---

## Permission System Architecture

### Permission Naming Convention

Permissions follow the pattern: `module.function.action` or `module.action`

Examples:
- `user.account.create` → User module, Account function, Create action
- `course.content.view` → Course module, Content function, View action
- `dashboard.admin.view` → Dashboard module, Admin function, View action
- `system.superadmin` → System module, Superadmin (special permission)

### All Available Permissions

#### System Permissions
```typescript
'system.superadmin'
'system.organizations.*'
'system.users.*'
'system.roles.*'
'system.settings.*'
```

#### User Module Permissions
```typescript
// Account Management
'user.account.create'
'user.account.view'
'user.account.edit'
'user.account.delete'
'user.account.list'

// Role Management
'user.role.create'
'user.role.view'
'user.role.edit'
'user.role.delete'
'user.role.list'

// Profile Management
'user.profile.view'
'user.profile.edit'
'user.profile.view.others'
'user.profile.edit.others'
```

#### Course Module Permissions
```typescript
// Course Management
'course.create'
'course.view'
'course.edit'
'course.delete'
'course.list'
'course.enroll'
'course.publish'

// Content Management
'course.content.create'
'course.content.view'
'course.content.edit'
'course.content.delete'

// Resources
'course.resource.create'
'course.resource.view'
'course.resource.edit'
'course.resource.delete'

// Assessment
'course.assessment.create'
'course.assessment.view'
'course.assessment.edit'
'course.assessment.delete'
'course.assessment.take'
'course.assessment.grade'

// Grading
'course.grading.view'
'course.grading.edit'

// Pricing
'course.pricing.view'
'course.pricing.edit'
```

#### Assessment Module Permissions
```typescript
// Quizzes
'assessment.quiz.create'
'assessment.quiz.view'
'assessment.quiz.edit'
'assessment.quiz.delete'
'assessment.quiz.take'

// Assignments
'assessment.assignment.create'
'assessment.assignment.view'
'assessment.assignment.edit'
'assessment.assignment.delete'
'assessment.assignment.submit'
'assessment.assignment.grade'

// Practicum
'assessment.practicum.create'
'assessment.practicum.view'
'assessment.practicum.edit'
'assessment.practicum.delete'
```

#### Learner Module Permissions
```typescript
'learner.view'
'learner.progress.view'
'learner.progress.edit'
```

#### Coaching Module Permissions
```typescript
'coaching.view'
'coaching.create'
'coaching.edit'
'coaching.delete'
```

#### Organization Module Permissions
```typescript
'organization.view'
'organization.create'
'organization.edit'
'organization.delete'
'organization.settings.view'
'organization.settings.edit'
```

#### Resource Module Permissions
```typescript
'resource.create'
'resource.view'
'resource.edit'
'resource.delete'
'resource.list'
```

#### Question Library Permissions
```typescript
'question.create'
'question.view'
'question.edit'
'question.delete'
'question.list'
```

#### AI Module Permissions
```typescript
'ai.generate'
'ai.view'
'ai.list'
```

#### Exam Module Permissions
```typescript
'assessment.create'
'assessment.view'
'assessment.edit'
'assessment.delete'
'assessment.list'
'assessment.take'
'assessment.grade'
```

#### Dashboard Permissions (Critical for Routing)
```typescript
'dashboard.superadmin.view'
'dashboard.admin.view'
'dashboard.instructor.view'
'dashboard.coach.view'
'dashboard.learner.view'
```

### Global Roles & Their Dashboard Permissions

| Role | Dashboard Permission | Description |
|------|---------------------|-------------|
| **superadmin** | `dashboard.superadmin.view` | System superadmin with full access |
| **admin** | `dashboard.admin.view` | Organizational administrator |
| **instructor** | `dashboard.instructor.view` | Course instructor |
| **coach** | `dashboard.coach.view` | Learner support coach |
| **learner** | `dashboard.learner.view` | Student/learner |

---

## Dashboard Routing

### Dashboard Permission Priority

Each user should have **exactly one** dashboard permission. Check in this order:

1. `dashboard.superadmin.view` (highest priority)
2. `dashboard.admin.view`
3. `dashboard.instructor.view`
4. `dashboard.coach.view`
5. `dashboard.learner.view` (lowest priority)

### Dashboard Routing Logic

```typescript
function getDashboardRoute(userPermissions: string[]): string {
  // Check in priority order (superadmin first)
  if (userPermissions.includes('dashboard.superadmin.view')) {
    return '/dashboard/superadmin';
  }
  if (userPermissions.includes('dashboard.admin.view')) {
    return '/dashboard/admin';
  }
  if (userPermissions.includes('dashboard.instructor.view')) {
    return '/dashboard/instructor';
  }
  if (userPermissions.includes('dashboard.coach.view')) {
    return '/dashboard/coach';
  }
  if (userPermissions.includes('dashboard.learner.view')) {
    return '/dashboard/learner';
  }

  // Fallback: redirect to unauthorized or login
  throw new Error('No dashboard permission found');
}
```

### Next.js Dashboard Redirect (App Router)

```typescript
// app/dashboard/page.tsx or app/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function DashboardRedirect() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      const dashboardRoute = getDashboardRoute(user.permissions);
      router.replace(dashboardRoute);
    } else if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  return <div>Redirecting...</div>;
}
```

---

## Next.js Router Guards

### 1. Permission-Based Route Guard (Middleware)

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected routes and their required permissions
const protectedRoutes: Record<string, string[]> = {
  '/admin': ['dashboard.admin.view'],
  '/admin/users': ['user.account.view'],
  '/admin/roles': ['user.role.view'],
  '/admin/courses': ['course.view'],
  '/instructor': ['dashboard.instructor.view'],
  '/instructor/courses': ['course.view'],
  '/instructor/grading': ['course.grading.view', 'course.grading.edit'],
  '/coach': ['dashboard.coach.view'],
  '/coach/learners': ['learner.view'],
  '/learner': ['dashboard.learner.view'],
  '/learner/courses': ['course.view'],
  '/superadmin': ['dashboard.superadmin.view'],
};

export function middleware(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;
  const { pathname } = request.nextUrl;

  // Check if route requires authentication
  const requiresAuth = Object.keys(protectedRoutes).some(route =>
    pathname.startsWith(route)
  );

  if (requiresAuth && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // For protected routes, verify permissions
  if (token && requiresAuth) {
    try {
      // Decode JWT to get user info (you'll need to implement this)
      const user = decodeJWT(token);

      if (!user) {
        return NextResponse.redirect(new URL('/login', request.url));
      }

      // Get required permissions for this route
      const routePermissions = Object.entries(protectedRoutes)
        .find(([route]) => pathname.startsWith(route))?.[1] || [];

      if (routePermissions.length > 0) {
        // Check if user has required permissions
        const hasPermission = checkPermissions(
          user.permissions || [],
          routePermissions
        );

        if (!hasPermission) {
          return NextResponse.redirect(new URL('/unauthorized', request.url));
        }
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/instructor/:path*',
    '/coach/:path*',
    '/learner/:path*',
    '/superadmin/:path*',
  ],
};
```

### 2. Component-Level Permission Guard

```typescript
// components/guards/PermissionGuard.tsx
'use client';

import { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';

interface PermissionGuardProps {
  children: ReactNode;
  requiredPermissions: string[];
  fallback?: ReactNode;
  redirectTo?: string;
}

export function PermissionGuard({
  children,
  requiredPermissions,
  fallback = null,
  redirectTo = '/unauthorized',
}: PermissionGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  // Superadmin bypass
  if (user.permissions?.includes('system.superadmin')) {
    return <>{children}</>;
  }

  // Check if user has all required permissions
  const hasPermission = requiredPermissions.every(permission =>
    user.permissions?.includes(permission)
  );

  if (!hasPermission) {
    if (redirectTo) {
      router.push(redirectTo);
      return null;
    }
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
```

### 3. Hook-Based Permission Check

```typescript
// hooks/usePermissions.ts
import { useAuth } from './useAuth';

export function usePermissions() {
  const { user } = useAuth();

  const hasPermission = (permission: string): boolean => {
    if (!user?.permissions) return false;

    // Superadmin has all permissions
    if (user.permissions.includes('system.superadmin')) {
      return true;
    }

    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;

    if (user.permissions.includes('system.superadmin')) {
      return true;
    }

    return permissions.some(permission =>
      user.permissions?.includes(permission)
    );
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;

    if (user.permissions.includes('system.superadmin')) {
      return true;
    }

    return permissions.every(permission =>
      user.permissions?.includes(permission)
    );
  };

  const getDashboardRoute = (): string | null => {
    if (!user?.permissions) return null;

    const dashboardPermissions = [
      'dashboard.superadmin.view',
      'dashboard.admin.view',
      'dashboard.instructor.view',
      'dashboard.coach.view',
      'dashboard.learner.view',
    ];

    for (const permission of dashboardPermissions) {
      if (user.permissions.includes(permission)) {
        return permission.replace('dashboard.', '/dashboard/').replace('.view', '');
      }
    }

    return null;
  };

  const isSuperadmin = (): boolean => {
    return hasPermission('system.superadmin');
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    getDashboardRoute,
    isSuperadmin,
    permissions: user?.permissions || [],
  };
}
```

### 4. Page-Level Route Protection (App Router)

```typescript
// app/admin/users/page.tsx
'use client';

import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { UsersList } from '@/components/admin/UsersList';

export default function AdminUsersPage() {
  return (
    <PermissionGuard requiredPermissions={['user.account.view']}>
      <div>
        <h1>User Management</h1>
        <UsersList />
      </div>
    </PermissionGuard>
  );
}
```

### 5. Conditional Rendering Based on Permissions

```typescript
// components/admin/UserActions.tsx
'use client';

import { usePermissions } from '@/hooks/usePermissions';

export function UserActions({ userId }: { userId: string }) {
  const { hasPermission } = usePermissions();

  return (
    <div className="flex gap-2">
      {hasPermission('user.account.view') && (
        <button>View User</button>
      )}
      {hasPermission('user.account.edit') && (
        <button>Edit User</button>
      )}
      {hasPermission('user.account.delete') && (
        <button>Delete User</button>
      )}
    </div>
  );
}
```

---

## Permission Checking Utilities

### TypeScript Permission Constants (Frontend)

```typescript
// lib/permissions.ts
export const PERMISSIONS = {
  // System
  SYSTEM_SUPERADMIN: 'system.superadmin',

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
```

### Permission Helper Functions

```typescript
// lib/permission-helpers.ts
import { PERMISSIONS } from './permissions';

export function checkPermission(
  userPermissions: string[],
  requiredPermission: string
): boolean {
  // Superadmin bypass
  if (userPermissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
    return true;
  }

  return userPermissions.includes(requiredPermission);
}

export function checkAnyPermission(
  userPermissions: string[],
  requiredPermissions: string[]
): boolean {
  if (userPermissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
    return true;
  }

  return requiredPermissions.some(permission =>
    userPermissions.includes(permission)
  );
}

export function checkAllPermissions(
  userPermissions: string[],
  requiredPermissions: string[]
): boolean {
  if (userPermissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
    return true;
  }

  return requiredPermissions.every(permission =>
    userPermissions.includes(permission)
  );
}

export function getDashboardPermission(
  userPermissions: string[]
): string | null {
  const dashboardPermissions = [
    PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
    PERMISSIONS.DASHBOARD_ADMIN_VIEW,
    PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
    PERMISSIONS.DASHBOARD_COACH_VIEW,
    PERMISSIONS.DASHBOARD_LEARNER_VIEW,
  ];

  return dashboardPermissions.find(permission =>
    userPermissions.includes(permission)
  ) || null;
}

export function getDashboardRoute(userPermissions: string[]): string {
  const dashboardPerm = getDashboardPermission(userPermissions);

  if (!dashboardPerm) {
    throw new Error('No dashboard permission found');
  }

  // Convert 'dashboard.admin.view' to '/dashboard/admin'
  return dashboardPerm
    .replace('dashboard.', '/dashboard/')
    .replace('.view', '');
}

export function isSuperadmin(userPermissions: string[]): boolean {
  return userPermissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN);
}
```

---

## TypeScript Types & Interfaces

### User Types

```typescript
// types/user.ts
export interface User {
  userId: string;
  email: string;
  username: string;
  roles: string[];
  permissions: string[];
  userOrganizations: UserOrganization[];
}

export interface UserOrganization {
  organizationId: string;
  organizationName: string;
  isAdmin: boolean;
  role: string | null;
  status: string | null;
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
```

### Auth Context Type

```typescript
// types/auth.ts
import { User } from './user';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}
```

---

## Implementation Examples

### 1. Auth Context Provider

```typescript
// contexts/AuthContext.tsx
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/types/user';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check for existing session on mount
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = document.cookie
        .split('; ')
        .find(row => row.startsWith('access_token='))
        ?.split('=')[1];

      if (!token) {
        setIsLoading(false);
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/whoami`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Token invalid, clear it
        document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error('Login failed');
    }

    const data = await response.json();

    // Store token in cookie
    document.cookie = `access_token=${data.access_token}; path=/; max-age=7200`; // 2 hours

    // Set user data
    setUser({
      userId: data.userId,
      email: data.email,
      username: data.username,
      roles: data.roles,
      permissions: data.permissions,
      userOrganizations: [],
    });

    // Redirect to appropriate dashboard
    const dashboardRoute = getDashboardRoute(data.permissions);
    router.push(dashboardRoute);
  };

  const logout = () => {
    document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setUser(null);
    router.push('/login');
  };

  const refreshUser = async () => {
    await checkAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

### 2. Dashboard Layout with Permission Check

```typescript
// app/dashboard/admin/layout.tsx
'use client';

import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { PERMISSIONS } from '@/lib/permissions';

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PermissionGuard
      requiredPermissions={[PERMISSIONS.DASHBOARD_ADMIN_VIEW]}
      redirectTo="/unauthorized"
    >
      <div className="admin-dashboard">
        <AdminSidebar />
        <main>{children}</main>
      </div>
    </PermissionGuard>
  );
}
```

### 3. Protected API Route Handler

```typescript
// app/api/courses/route.ts (Next.js API Route)
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;

  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const user = await verifyToken(token);

  if (!user) {
    return NextResponse.json(
      { error: 'Invalid token' },
      { status: 401 }
    );
  }

  // Check permission
  if (!user.permissions.includes('course.view') &&
      !user.permissions.includes('system.superadmin')) {
    return NextResponse.json(
      { error: 'Forbidden: Missing required permission' },
      { status: 403 }
    );
  }

  // Fetch courses from backend
  const response = await fetch(`${process.env.API_URL}/courses`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();
  return NextResponse.json(data);
}
```

### 4. Conditional Feature Rendering

```typescript
// components/courses/CourseActions.tsx
'use client';

import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/lib/permissions';

export function CourseActions({ courseId }: { courseId: string }) {
  const { hasPermission } = usePermissions();

  return (
    <div className="flex gap-2">
      {hasPermission(PERMISSIONS.COURSE_VIEW) && (
        <button onClick={() => viewCourse(courseId)}>View</button>
      )}
      {hasPermission(PERMISSIONS.COURSE_EDIT) && (
        <button onClick={() => editCourse(courseId)}>Edit</button>
      )}
      {hasPermission(PERMISSIONS.COURSE_DELETE) && (
        <button onClick={() => deleteCourse(courseId)}>Delete</button>
      )}
      {hasPermission(PERMISSIONS.COURSE_PUBLISH) && (
        <button onClick={() => publishCourse(courseId)}>Publish</button>
      )}
    </div>
  );
}
```

---

## API Error Handling

### Permission Error Responses

When a user lacks required permissions, the backend returns:

```typescript
// 403 Forbidden
{
  "statusCode": 403,
  "message": "Missing required permissions: course.create, course.edit",
  "error": "Forbidden"
}
```

### Handling Permission Errors in Frontend

```typescript
// lib/api-client.ts
import { PERMISSIONS } from './permissions';

export async function apiRequest(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = document.cookie
    .split('; ')
    .find(row => row.startsWith('access_token='))
    ?.split('=')[1];

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 403) {
    const error = await response.json();
    throw new PermissionError(error.message);
  }

  if (response.status === 401) {
    // Token expired or invalid
    document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }

  return response;
}

class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}
```

---

## Best Practices

### 1. Always Check Permissions, Not Roles

❌ **Bad:**
```typescript
if (user.roles.includes('admin')) {
  // Show admin features
}
```

✅ **Good:**
```typescript
if (hasPermission('user.account.view')) {
  // Show user management
}
```

### 2. Use Permission Constants, Not Strings

❌ **Bad:**
```typescript
if (hasPermission('user.account.view')) {
  // ...
}
```

✅ **Good:**
```typescript
import { PERMISSIONS } from '@/lib/permissions';

if (hasPermission(PERMISSIONS.USER_ACCOUNT_VIEW)) {
  // ...
}
```

### 3. Handle Superadmin Bypass

Always check for `system.superadmin` permission first:

```typescript
function hasPermission(permission: string): boolean {
  if (user.permissions.includes('system.superadmin')) {
    return true; // Superadmin has all permissions
  }
  return user.permissions.includes(permission);
}
```

### 4. Store Permissions in State

After login, store permissions in your auth context/state:

```typescript
// After successful login
setUser({
  ...userData,
  permissions: loginResponse.permissions, // Store from login response
});
```

### 5. Refresh User Data Periodically

Call `/auth/whoami` to refresh user permissions if roles change:

```typescript
// Refresh user data every 5 minutes
useEffect(() => {
  const interval = setInterval(() => {
    refreshUser();
  }, 5 * 60 * 1000);

  return () => clearInterval(interval);
}, []);
```

### 6. Dashboard Routing Priority

Always check dashboard permissions in priority order (superadmin → admin → instructor → coach → learner):

```typescript
const DASHBOARD_PRIORITY = [
  'dashboard.superadmin.view',
  'dashboard.admin.view',
  'dashboard.instructor.view',
  'dashboard.coach.view',
  'dashboard.learner.view',
];
```

---

## Testing Checklist

- [ ] User can log in and receive permissions array
- [ ] Dashboard routing works correctly for each role
- [ ] Permission guards block unauthorized access
- [ ] Superadmin can access all routes
- [ ] Permission errors are handled gracefully
- [ ] Token expiration redirects to login
- [ ] Conditional rendering based on permissions works
- [ ] API calls include proper authorization headers
- [ ] User data refreshes when permissions change

---

## API Endpoints Reference

### Authentication

- **POST** `/auth/login` - Login and get JWT token + permissions
- **GET** `/auth/whoami` - Get current user with permissions
- **POST** `/auth/logout` - Logout (frontend should clear token)

### Permissions

- **GET** `/api/permissions` - Get all available permissions
- **GET** `/api/permissions/structure` - Get permission structure for UI

### Example Login Request

```bash
POST /auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "password123"
}
```

### Example Login Response

```json
{
  "userId": "uuid-here",
  "username": "admin",
  "email": "admin@example.com",
  "image": null,
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "roles": ["admin"],
  "permissions": [
    "dashboard.admin.view",
    "user.account.create",
    "user.account.view",
    "user.account.edit",
    "course.create",
    "course.view",
    ...
  ]
}
```

---

## Summary

1. **Permissions are in the login response** - Store them in your auth state
2. **One role = one dashboard permission** - Use this for routing
3. **Check permissions, not roles** - More granular control
4. **Superadmin bypass** - Always check `system.superadmin` first
5. **Use constants** - Import permission constants, don't use strings
6. **Guard routes** - Use middleware and component guards
7. **Handle errors** - Gracefully handle 403/401 responses

This system provides fine-grained access control while maintaining simplicity for frontend routing through dashboard permissions.


