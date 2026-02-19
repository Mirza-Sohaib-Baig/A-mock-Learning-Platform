import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearnerDashboardController } from './controllers/learner-dashboard.controller';
import { LearnerDashboardService } from './services/learner-dashboard.service';
import { Course } from '../courses/entities/course.entity';
import { User } from '../users/entities/user.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { CourseProgress } from './resources/entities/course-progress.entity';
import { LearnerActivity } from './entities/learner-activity.entity';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';
import { RbacModule } from '../rbac/rbac.module';
import { CoursesModule } from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      User,
      CourseEnrollment,
      CourseProgress,
      LearnerActivity,
      UnifiedCourseProgress,
    ]),
    RbacModule,
    CoursesModule,
  ],
  controllers: [LearnerDashboardController],
  providers: [LearnerDashboardService],
  exports: [LearnerDashboardService],
})
export class LearnerDashboardModule {}
