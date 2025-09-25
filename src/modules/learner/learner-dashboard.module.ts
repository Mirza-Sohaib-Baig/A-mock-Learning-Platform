import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearnerDashboardController } from './controllers/learner-dashboard.controller';
import { LearnerDashboardService } from './services/learner-dashboard.service';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { CourseProgress } from '../resources/entities/course-progress.entity';
import { LearnerActivity } from '../entities/learner-activity.entity';
import { Webinar } from '../entities/webinar.entity';
import { WebinarRegistration } from '../entities/webinar-registration.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      User,
      CourseEnrollment,
      CourseProgress,
      LearnerActivity,
      Webinar,
      WebinarRegistration,
    ]),
  ],
  controllers: [LearnerDashboardController],
  providers: [LearnerDashboardService],
  exports: [LearnerDashboardService],
})
export class LearnerDashboardModule {}
