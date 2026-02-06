import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoachDashboardController } from './controllers/coach-dashboard.controller';
import { CoachDashboardService } from './services/coach-dashboard.service';
import { CourseCoachAssignment } from '../courses/entities/course-coach-assignment.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Case } from '../case-management/entities/case.entity';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CourseCoachAssignment,
      CourseEnrollment,
      Case,
    ]),
    RbacModule,
  ],
  controllers: [CoachDashboardController],
  providers: [CoachDashboardService],
  exports: [CoachDashboardService],
})
export class CoachModule {}

