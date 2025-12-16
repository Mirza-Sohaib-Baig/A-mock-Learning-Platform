import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Guards
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SuperadminGuard } from '../../common/guards/superadmin.guard';
import { OrganizationPermissionsGuard } from '../../common/guards/organization-permissions.guard';

// Services
import { PermissionCacheService } from '../../common/services/permission-cache.service';
import { PermissionHelperService } from '../../common/services/permission-helper.service';
import { UserRolesService } from './user-roles/services/user-roles.service';
import { AuditLogService } from './audit-log/services/audit-log.service';

// Entities
import { Role } from '../roles/entities/role.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { User } from '../users/entities/user.entity';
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
  controllers: [],
  providers: [
    // Guards
    PermissionsGuard,
    RolesGuard,
    JwtAuthGuard,
    SuperadminGuard,
    OrganizationPermissionsGuard,

    // Services
    PermissionCacheService,
    PermissionHelperService,
    UserRolesService,
    AuditLogService,
  ],
  exports: [
    // Export guards for use in other modules
    PermissionsGuard,
    RolesGuard,
    JwtAuthGuard,
    SuperadminGuard,
    OrganizationPermissionsGuard,

    // Export services for use in other modules
    PermissionCacheService,
    PermissionHelperService,
    UserRolesService,
    AuditLogService,
  ],
})
export class RbacModule {}
