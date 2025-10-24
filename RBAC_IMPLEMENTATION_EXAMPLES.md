# RBAC Implementation Examples

## Usage Patterns

### 1. Basic Permission-Based Endpoints

```typescript
import { Controller, Get, Post, Delete, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';

@Controller('courses')
export class CoursesController {
  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('course.content.view')
  async getAllCourses() {
    // Only users with 'course.content.view' permission can access
    return this.coursesService.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('course.content.create')
  async createCourse(@Body() dto: CreateCourseDto) {
    // Only users with 'course.content.create' permission can create
    return this.coursesService.create(dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('course.content.delete')
  async deleteCourse(@Param('id') id: string) {
    // Only users with 'course.content.delete' permission can delete
    return this.coursesService.remove(id);
  }
}
```

### 2. Multiple Permission Requirements

```typescript
@Controller('admin')
export class AdminController {
  @Post('users')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('user.account.create', 'user.roles.assign')
  async createUser(@Body() dto: CreateUserDto) {
    // User needs BOTH permissions to create users
    return this.usersService.create(dto);
  }

  @Get('analytics')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('system.analytics.view', 'system.reports.generate')
  async getAnalytics() {
    // User needs BOTH permissions to view analytics
    return this.analyticsService.generateReport();
  }
}
```

### 3. Mixed Role + Permission Checks

```typescript
@Controller('instructor')
export class InstructorController {
  @Get('dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(Role.Instructor, Role.Admin)
  @RequirePermissions('instructor.dashboard.view')
  async getDashboard() {
    // User must have Instructor OR Admin role AND dashboard permission
    return this.instructorService.getDashboard();
  }

  @Post('courses/:id/grade')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard, InstructorCourseGuard)
  @Roles(Role.Instructor, Role.Admin)
  @RequirePermissions('assessment.grading.edit')
  async gradeAssignment(@Param('id') courseId: string) {
    // User must have role + permission + be course instructor
    return this.instructorService.gradeAssignment(courseId);
  }
}
```

### 4. Service-Level Permission Checks

```typescript
@Injectable()
export class CoursesService {
  constructor(private permissionCacheService: PermissionCacheService) {}

  async updateCourse(courseId: string, updateDto: UpdateCourseDto, user: any) {
    // Check permissions at service level
    const userPermissions =
      await this.permissionCacheService.getUserPermissions(user.userId);

    if (!userPermissions.has('course.content.edit')) {
      throw new ForbiddenException(
        'You do not have permission to edit courses',
      );
    }

    // Additional business logic checks
    const course = await this.courseRepository.findOne({ where: { courseId } });

    // Check if user is course owner (for instructors)
    if (
      course.instructorId !== user.userId &&
      !userPermissions.has('course.content.edit_all')
    ) {
      throw new ForbiddenException('You can only edit your own courses');
    }

    return this.courseRepository.save({ ...course, ...updateDto });
  }
}
```

### 5. Admin Role Management

```typescript
@Controller('admin/rbac')
@UseGuards(JwtAuthGuard, SuperadminGuard)
export class RbacController {
  constructor(
    private rolesService: RolesService,
    private userRolesService: UserRolesService,
    private permissionCacheService: PermissionCacheService,
  ) {}

  @Post('roles/:roleId/permissions')
  async setRolePermissions(
    @Param('roleId') roleId: string,
    @Body() dto: SetRolePermissionsDto,
    @Request() req,
  ) {
    // Set permissions for a role
    const role = await this.rolesService.setPermissions(
      roleId,
      dto.permissionIds,
    );

    // Invalidate cache for all users with this role
    await this.permissionCacheService.invalidateRoleUsers(roleId);

    return role;
  }

  @Post('users/:userId/assign-role')
  async assignRoleToUser(
    @Param('userId') userId: string,
    @Body() dto: AssignRoleDto,
    @Request() req,
  ) {
    return this.userRolesService.assignRole({
      userId,
      roleId: dto.roleId,
      assignedBy: req.user.userId,
    });
  }

  @Get('users/:userId/permissions')
  async getUserPermissions(@Param('userId') userId: string) {
    const permissions =
      await this.userRolesService.getUserEffectivePermissions(userId);
    return { permissions };
  }
}
```

## Frontend Integration Examples

### 1. Permission Hook (React)

```typescript
// hooks/usePermissions.ts
import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

export function usePermissions() {
  const { user } = useContext(AuthContext);

  const hasPermission = (permission: string): boolean => {
    if (!user?.permissions) return false;
    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;
    return permissions.some((permission) =>
      user.permissions.includes(permission),
    );
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!user?.permissions) return false;
    return permissions.every((permission) =>
      user.permissions.includes(permission),
    );
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    permissions: user?.permissions || [],
  };
}
```

### 2. Conditional UI Components

```typescript
// components/CourseActions.tsx
import { usePermissions } from '../hooks/usePermissions';

export function CourseActions({ course }) {
  const { hasPermission } = usePermissions();

  return (
    <div className="course-actions">
      {hasPermission('course.content.view') && (
        <button onClick={() => viewCourse(course.id)}>
          View Course
        </button>
      )}

      {hasPermission('course.content.edit') && (
        <button onClick={() => editCourse(course.id)}>
          Edit Course
        </button>
      )}

      {hasPermission('course.content.delete') && (
        <button
          onClick={() => deleteCourse(course.id)}
          className="danger"
        >
          Delete Course
        </button>
      )}
    </div>
  );
}
```

### 3. Next.js Middleware

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('access_token');

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Decode JWT to get user permissions
  const user = decodeJWT(token.value);

  // Check dashboard access
  if (request.nextUrl.pathname.startsWith('/dashboard/admin')) {
    if (!user.roles.includes('admin') && !user.roles.includes('superadmin')) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  if (request.nextUrl.pathname.startsWith('/dashboard/instructor')) {
    if (!user.roles.includes('instructor') && !user.roles.includes('admin')) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*'],
};
```

## Testing Examples

### 1. Unit Tests for Guards

```typescript
// guards/permissions.guard.spec.ts
describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let permissionCacheService: PermissionCacheService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        {
          provide: PermissionCacheService,
          useValue: {
            getUserPermissions: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
    permissionCacheService = module.get<PermissionCacheService>(
      PermissionCacheService,
    );
  });

  it('should allow access when user has required permissions', async () => {
    const mockUser = { userId: 'user1', roles: ['admin'] };
    const mockPermissions = new Set(['course.content.create']);

    jest
      .spyOn(permissionCacheService, 'getUserPermissions')
      .mockResolvedValue(mockPermissions);

    const context = createMockExecutionContext({
      user: mockUser,
      handler: { permissions: ['course.content.create'] },
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should deny access when user lacks required permissions', async () => {
    const mockUser = { userId: 'user1', roles: ['learner'] };
    const mockPermissions = new Set(['course.content.view']);

    jest
      .spyOn(permissionCacheService, 'getUserPermissions')
      .mockResolvedValue(mockPermissions);

    const context = createMockExecutionContext({
      user: mockUser,
      handler: { permissions: ['course.content.create'] },
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
```

### 2. Integration Tests

```typescript
// courses.controller.integration.spec.ts
describe('CoursesController (Integration)', () => {
  let app: INestApplication;
  let authService: AuthService;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    authService = moduleFixture.get<AuthService>(AuthService);
  });

  it('should allow admin to create courses', async () => {
    const adminToken = await getTokenForRole('admin');

    const response = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Course',
        description: 'Test Description',
      })
      .expect(201);

    expect(response.body).toHaveProperty('courseId');
  });

  it('should deny learner from creating courses', async () => {
    const learnerToken = await getTokenForRole('learner');

    await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        title: 'Test Course',
        description: 'Test Description',
      })
      .expect(403);
  });
});
```

## Migration Examples

### 1. Create RBAC Tables

```typescript
// migrations/CreateRbacTables.ts
export class CreateRbacTables implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "actor_user_id" uuid NOT NULL,
        "entity_type" varchar(64) NOT NULL,
        "entity_id" varchar(64) NOT NULL,
        "action" varchar(64) NOT NULL,
        "details" jsonb,
        "created_at" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
      )
    `);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_actor" ON "audit_logs" ("actor_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_action" ON "audit_logs" ("action")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_created" ON "audit_logs" ("created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_logs"`);
  }
}
```

### 2. Seed Default Permissions

```typescript
// seeds/rbac.seed.ts
export class RbacSeeder {
  async seed(queryRunner: QueryRunner): Promise<void> {
    // Create base permissions
    const permissions = [
      // Course permissions
      {
        name: 'course.content.create',
        module: 'Course',
        function: 'Content',
        action: 'Create',
      },
      {
        name: 'course.content.view',
        module: 'Course',
        function: 'Content',
        action: 'View',
      },
      {
        name: 'course.content.edit',
        module: 'Course',
        function: 'Content',
        action: 'Edit',
      },
      {
        name: 'course.content.delete',
        module: 'Course',
        function: 'Content',
        action: 'Delete',
      },

      // User permissions
      {
        name: 'user.account.create',
        module: 'User',
        function: 'Account',
        action: 'Create',
      },
      {
        name: 'user.account.view',
        module: 'User',
        function: 'Account',
        action: 'View',
      },
      {
        name: 'user.account.edit',
        module: 'User',
        function: 'Account',
        action: 'Edit',
      },
      {
        name: 'user.account.delete',
        module: 'User',
        function: 'Account',
        action: 'Delete',
      },

      // System permissions
      {
        name: 'system.settings.view',
        module: 'System',
        function: 'Settings',
        action: 'View',
      },
      {
        name: 'system.settings.edit',
        module: 'System',
        function: 'Settings',
        action: 'Edit',
      },
    ];

    for (const perm of permissions) {
      await queryRunner.query(
        `
        INSERT INTO "permission" ("name", "module", "function", "action", "isActive")
        VALUES ($1, $2, $3, $4, true)
        ON CONFLICT ("name") DO NOTHING
      `,
        [perm.name, perm.module, perm.function, perm.action],
      );
    }

    // Create base roles
    const roles = [
      {
        name: 'Super Admin',
        description: 'Full system access',
        permissions: permissions.map((p) => p.name), // All permissions
      },
      {
        name: 'Admin',
        description: 'Organization administrator',
        permissions: [
          'course.content.create',
          'course.content.view',
          'course.content.edit',
          'user.account.create',
          'user.account.view',
          'user.account.edit',
          'system.settings.view',
        ],
      },
      {
        name: 'Instructor',
        description: 'Course instructor',
        permissions: [
          'course.content.create',
          'course.content.view',
          'course.content.edit',
          'user.account.view',
        ],
      },
      {
        name: 'Learner',
        description: 'Course consumer',
        permissions: ['course.content.view', 'user.account.view'],
      },
    ];

    for (const role of roles) {
      const roleResult = await queryRunner.query(
        `
        INSERT INTO "role" ("name", "description", "status")
        VALUES ($1, $2, true)
        ON CONFLICT ("name") DO NOTHING
        RETURNING "id"
      `,
        [role.name, role.description],
      );

      if (roleResult.length > 0) {
        const roleId = roleResult[0].id;

        // Assign permissions to role
        for (const permissionName of role.permissions) {
          const permResult = await queryRunner.query(
            `
            SELECT "id" FROM "permission" WHERE "name" = $1
          `,
            [permissionName],
          );

          if (permResult.length > 0) {
            await queryRunner.query(
              `
              INSERT INTO "role_permissions" ("role_id", "permission_id")
              VALUES ($1, $2)
              ON CONFLICT DO NOTHING
            `,
              [roleId, permResult[0].id],
            );
          }
        }
      }
    }
  }
}
```

This comprehensive RBAC implementation provides:

✅ **Fine-grained permission control**
✅ **Efficient caching system**
✅ **Audit logging**
✅ **Frontend integration patterns**
✅ **Testing examples**
✅ **Migration and seeding**

The system now supports the exact scenario you asked about: **Admins can create roles with limited permissions (e.g., only "View" access) and those restrictions will be properly enforced**.
