/**
 * Next.js Implementation Examples for Roles & Permissions
 *
 * Copy these examples to your Next.js frontend project and adapt as needed.
 */

// ============================================================================
// 1. Permission Hook Implementation
// ============================================================================

'use client';

import { useAuth } from '@/contexts/AuthContext';
import { PERMISSIONS, DASHBOARD_ROUTES } from '@/types/auth';

export function usePermissions() {
  const { user } = useAuth();

  const hasPermission = (permission: string): boolean => {
    if (!user?.permissions) return false;

    // Superadmin bypass
    if (user.permissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
      return true;
    }

    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;

    if (user.permissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
      return true;
    }

    return permissions.some(permission =>
      user.permissions?.includes(permission)
    );
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;

    if (user.permissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
      return true;
    }

    return permissions.every(permission =>
      user.permissions?.includes(permission)
    );
  };

  const getDashboardRoute = (): string | null => {
    if (!user?.permissions) return null;

    // Check in priority order
    const dashboardPermissions = [
      PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
      PERMISSIONS.DASHBOARD_ADMIN_VIEW,
      PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
      PERMISSIONS.DASHBOARD_COACH_VIEW,
      PERMISSIONS.DASHBOARD_LEARNER_VIEW,
    ];

    for (const permission of dashboardPermissions) {
      if (user.permissions.includes(permission)) {
        return DASHBOARD_ROUTES[permission] || null;
      }
    }

    return null;
  };

  const isSuperadmin = (): boolean => {
    return hasPermission(PERMISSIONS.SYSTEM_SUPERADMIN);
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

// ============================================================================
// 2. Permission Guard Component
// ============================================================================

'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';

interface PermissionGuardProps {
  children: ReactNode;
  requiredPermissions: string[];
  fallback?: ReactNode;
  redirectTo?: string;
  requireAll?: boolean; // If true, requires ALL permissions; if false, requires ANY
}

export function PermissionGuard({
  children,
  requiredPermissions,
  fallback = null,
  redirectTo = '/unauthorized',
  requireAll = true,
}: PermissionGuardProps) {
  const { user, isLoading } = useAuth();
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();
  const router = useRouter();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  // Check permissions
  const hasAccess = requireAll
    ? hasAllPermissions(requiredPermissions)
    : hasAnyPermission(requiredPermissions);

  if (!hasAccess) {
    if (redirectTo) {
      router.push(redirectTo);
      return null;
    }
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

// ============================================================================
// 3. Dashboard Redirect Component
// ============================================================================

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';

export function DashboardRedirect() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { getDashboardRoute } = usePermissions();

  useEffect(() => {
    if (!isLoading && user) {
      const dashboardRoute = getDashboardRoute();
      if (dashboardRoute) {
        router.replace(dashboardRoute);
      } else {
        router.replace('/unauthorized');
      }
    } else if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router, getDashboardRoute]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div>Redirecting to your dashboard...</div>
    </div>
  );
}

// ============================================================================
// 4. Conditional Feature Rendering
// ============================================================================

'use client';

import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/types/auth';

export function CourseActions({ courseId }: { courseId: string }) {
  const { hasPermission } = usePermissions();

  return (
    <div className="flex gap-2">
      {hasPermission(PERMISSIONS.COURSE_VIEW) && (
        <button
          className="btn btn-primary"
          onClick={() => viewCourse(courseId)}
        >
          View
        </button>
      )}
      {hasPermission(PERMISSIONS.COURSE_EDIT) && (
        <button
          className="btn btn-secondary"
          onClick={() => editCourse(courseId)}
        >
          Edit
        </button>
      )}
      {hasPermission(PERMISSIONS.COURSE_DELETE) && (
        <button
          className="btn btn-danger"
          onClick={() => deleteCourse(courseId)}
        >
          Delete
        </button>
      )}
      {hasPermission(PERMISSIONS.COURSE_PUBLISH) && (
        <button
          className="btn btn-success"
          onClick={() => publishCourse(courseId)}
        >
          Publish
        </button>
      )}
    </div>
  );
}

// ============================================================================
// 5. Protected Page Example
// ============================================================================

// app/admin/users/page.tsx
'use client';

import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { PERMISSIONS } from '@/types/auth';
import { UsersList } from '@/components/admin/UsersList';

export default function AdminUsersPage() {
  return (
    <PermissionGuard
      requiredPermissions={[PERMISSIONS.USER_ACCOUNT_VIEW]}
      redirectTo="/unauthorized"
    >
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">User Management</h1>
        <UsersList />
      </div>
    </PermissionGuard>
  );
}

// ============================================================================
// 6. Protected Layout Example
// ============================================================================

// app/dashboard/admin/layout.tsx
'use client';

import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { PERMISSIONS } from '@/types/auth';
import { AdminSidebar } from '@/components/admin/AdminSidebar';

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
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </PermissionGuard>
  );
}

// ============================================================================
// 7. Middleware Example (Next.js App Router)
// ============================================================================

// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected routes and their required permissions
const protectedRoutes: Record<string, string[]> = {
  '/admin': [PERMISSIONS.DASHBOARD_ADMIN_VIEW],
  '/admin/users': [PERMISSIONS.USER_ACCOUNT_VIEW],
  '/admin/roles': [PERMISSIONS.USER_ROLE_VIEW],
  '/admin/courses': [PERMISSIONS.COURSE_VIEW],
  '/instructor': [PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW],
  '/instructor/courses': [PERMISSIONS.COURSE_VIEW],
  '/instructor/grading': [PERMISSIONS.COURSE_GRADING_VIEW],
  '/coach': [PERMISSIONS.DASHBOARD_COACH_VIEW],
  '/coach/learners': [PERMISSIONS.LEARNER_VIEW],
  '/learner': [PERMISSIONS.DASHBOARD_LEARNER_VIEW],
  '/learner/courses': [PERMISSIONS.COURSE_VIEW],
  '/superadmin': [PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW],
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
      // Decode JWT to get user info (implement decodeJWT function)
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

// Helper functions (implement these)
function decodeJWT(token: string): any {
  // Implement JWT decoding logic
  // You can use a library like 'jose' or 'jsonwebtoken'
  return null;
}

function checkPermissions(
  userPermissions: string[],
  requiredPermissions: string[]
): boolean {
  // Superadmin bypass
  if (userPermissions.includes(PERMISSIONS.SYSTEM_SUPERADMIN)) {
    return true;
  }

  // Check if user has all required permissions
  return requiredPermissions.every(permission =>
    userPermissions.includes(permission)
  );
}

// ============================================================================
// 8. API Client with Permission Error Handling
// ============================================================================

// lib/api-client.ts
import { PERMISSIONS } from '@/types/auth';

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export async function apiRequest(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getCookie('access_token');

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
    throw new PermissionError(error.message || 'Forbidden: Missing required permission');
  }

  if (response.status === 401) {
    // Token expired or invalid
    clearCookie('access_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }

  return response;
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))
    ?.split('=')[1];
}

function clearCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

// ============================================================================
// 9. Navigation Menu with Permission Checks
// ============================================================================

'use client';

import Link from 'next/link';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/types/auth';

export function NavigationMenu() {
  const { hasPermission, isSuperadmin } = usePermissions();

  return (
    <nav>
      <ul>
        {/* Dashboard links - show based on dashboard permission */}
        {hasPermission(PERMISSIONS.DASHBOARD_ADMIN_VIEW) && (
          <li><Link href="/dashboard/admin">Admin Dashboard</Link></li>
        )}
        {hasPermission(PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW) && (
          <li><Link href="/dashboard/instructor">Instructor Dashboard</Link></li>
        )}
        {hasPermission(PERMISSIONS.DASHBOARD_LEARNER_VIEW) && (
          <li><Link href="/dashboard/learner">My Dashboard</Link></li>
        )}

        {/* Admin features */}
        {hasPermission(PERMISSIONS.USER_ACCOUNT_VIEW) && (
          <li><Link href="/admin/users">Users</Link></li>
        )}
        {hasPermission(PERMISSIONS.USER_ROLE_VIEW) && (
          <li><Link href="/admin/roles">Roles</Link></li>
        )}

        {/* Course features */}
        {hasPermission(PERMISSIONS.COURSE_VIEW) && (
          <li><Link href="/courses">Courses</Link></li>
        )}
        {hasPermission(PERMISSIONS.COURSE_CREATE) && (
          <li><Link href="/courses/create">Create Course</Link></li>
        )}

        {/* Grading (Instructor) */}
        {hasPermission(PERMISSIONS.COURSE_GRADING_VIEW) && (
          <li><Link href="/instructor/grading">Grading</Link></li>
        )}

        {/* Superadmin only */}
        {isSuperadmin() && (
          <li><Link href="/superadmin">Superadmin Panel</Link></li>
        )}
      </ul>
    </nav>
  );
}


