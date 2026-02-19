import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationsController } from './controllers/organizations.controller';
import { OrganizationsService } from './services/organizations.service';
import { SuperadminDashboardController } from './controllers/superadmin-dashboard.controller';
import { SuperadminDashboardService } from './services/superadmin-dashboard.service';
import { Organization } from './entities/organization.entity';
import { OrganizationLogo } from './entities/organization-logo.entity';
import { UserOrganization } from './entities/user-organization.entity';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { Course } from '../courses/entities/course.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';
import { RbacModule } from '../rbac/rbac.module';
import { UsersModule } from '../users/users.module';
import { CoursesModule } from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      OrganizationLogo,
      UserOrganization,
      User,
      Role,
      Course,
      CourseEnrollment,
      UnifiedCourseProgress,
    ]),
    RbacModule,
    UsersModule,
    CoursesModule, // Import to use SpacesService
  ],
  controllers: [OrganizationsController, SuperadminDashboardController],
  providers: [OrganizationsService, SuperadminDashboardService],
  exports: [OrganizationsService, SuperadminDashboardService],
})
export class OrganizationsModule {}
