import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScormProgressController } from './controllers/scorm-progress.controller';
import { ScormReportingController } from './controllers/scorm-reporting.controller';
import { VideoProgressController } from './controllers/video-progress.controller';
import { UnifiedProgressController } from './controllers/unified-progress.controller';
import { ScormProgressService } from './services/scorm-progress.service';
import { ScormReportingService } from './services/scorm-reporting.service';
import { VideoAnalyticsService } from './services/video-analytics.service';
import { UnifiedProgressService } from './services/unified-progress.service';
import { ScormSession } from './entities/scorm-session.entity';
import { LessonProgress } from './entities/lesson-progress.entity';
import { CourseProgressSummary } from './entities/course-progress-summary.entity';
import { UnifiedCourseProgress } from './entities/unified-course-progress.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Course } from '../courses/entities/course.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      // Legacy entities (will be removed after migration)
      ScormSession,
      LessonProgress,
      CourseProgressSummary,
      // New unified entity
      UnifiedCourseProgress,
      // Supporting entities
      CourseEnrollment,
      Course,
      User,
    ]),
  ],
  controllers: [
    ScormProgressController, 
    ScormReportingController, 
    VideoProgressController,
    UnifiedProgressController,
  ],
  providers: [
    ScormProgressService, 
    ScormReportingService, 
    VideoAnalyticsService,
    UnifiedProgressService,
  ],
  exports: [
    ScormProgressService, 
    ScormReportingService, 
    VideoAnalyticsService,
    UnifiedProgressService,
  ],
})
export class ScormProgressModule {}
