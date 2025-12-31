import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseManagementService } from './services/case-management.service';
import { CaseManagementController } from './controllers/case-management.controller';
import { Case } from './entities/case.entity';
import { CaseNote } from './entities/case-note.entity';
import { User } from '../users/entities/user.entity';
import { Course } from '../courses/entities/course.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Role } from '../roles/entities/role.entity';
import { UserOrganization } from '../organizations/entities/user-organization.entity';
import { FlagType } from './entities/flag-type.entity';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Case, CaseNote, User, Course, CourseEnrollment, Role, UserOrganization, FlagType]),
    RbacModule,
  ],
  controllers: [CaseManagementController],
  providers: [CaseManagementService],
  exports: [CaseManagementService],
})
export class CaseManagementModule {}

