import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Guards
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SuperadminGuard } from '../common/guards/superadmin.guard';
import { InstructorCourseGuard } from '../common/guards/instructor-course.guard';

// Services
import { PermissionCacheService } from '../common/services/permission-cache.service';
import { RolesService } from './roles/services/roles.service';
import { PermissionsService } from './permissions/services/permissions.service';
import { UserRolesService } from './user-roles/services/user-roles.service';
import { AuditLogService } from './audit-log/services/audit-log.service';

// Controllers
import { RolesController } from './roles/controllers/roles.controller';
import { PermissionsController } from './permissions/controllers/permissions.controller';
import { UserRolesController } from './user-roles/controllers/user-roles.controller';
import { AuditLogController } from './audit-log/controllers/audit-log.controller';

// Entities
import { Role } from './roles/entities/role.entity';
import { Permission } from './permissions/entities/permission.entity';
import { User } from '../modules/users/entities/user.entity';
import { AuditLog } from './audit-log/entities/audit-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Role, Permission, User, AuditLog]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '2h' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [
    RolesController,
    PermissionsController,
    UserRolesController,
    AuditLogController,
  ],
  providers: [
    // Guards
    PermissionsGuard,
    RolesGuard,
    JwtAuthGuard,
    SuperadminGuard,
    InstructorCourseGuard,

    // Services
    PermissionCacheService,
    RolesService,
    PermissionsService,
    UserRolesService,
    AuditLogService,
  ],
  exports: [
    // Export guards for use in other modules
    PermissionsGuard,
    RolesGuard,
    JwtAuthGuard,
    SuperadminGuard,
    InstructorCourseGuard,

    // Export services for use in other modules
    PermissionCacheService,
    RolesService,
    PermissionsService,
    UserRolesService,
    AuditLogService,
  ],
})
export class RbacModule {}
