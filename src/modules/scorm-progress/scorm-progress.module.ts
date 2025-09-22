import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScormProgressController } from './controllers/scorm-progress.controller';
import { ScormReportingController } from './controllers/scorm-reporting.controller';
import { ScormProgressService } from './services/scorm-progress.service';
import { ScormReportingService } from './services/scorm-reporting.service';
import { ScormSession } from './entities/scorm-session.entity';
import { LessonProgress } from './entities/lesson-progress.entity';
import { CourseProgressSummary } from './entities/course-progress-summary.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Course } from '../courses/entities/course.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ScormSession,
      LessonProgress,
      CourseProgressSummary,
      CourseEnrollment,
      Course,
      User,
    ]),
  ],
  controllers: [ScormProgressController, ScormReportingController],
  providers: [ScormProgressService, ScormReportingService],
  exports: [ScormProgressService, ScormReportingService],
})
export class ScormProgressModule {}
