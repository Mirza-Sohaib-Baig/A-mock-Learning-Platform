import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScormProgressController } from './controllers/scorm-progress.controller';
import { ScormReportingController } from './controllers/scorm-reporting.controller';
import { VideoProgressController } from './controllers/video-progress.controller';
import { UnifiedProgressController } from './controllers/unified-progress.controller';
import { ScormApiController } from './controllers/scorm-api.controller';
import { ScormLauncherController } from './controllers/scorm-launcher.controller';
import { ScormProgressService } from './services/scorm-progress.service';
import { ScormReportingService } from './services/scorm-reporting.service';
import { VideoAnalyticsService } from './services/video-analytics.service';
import { UnifiedProgressService } from './services/unified-progress.service';
import { ScormApiService } from './services/scorm-api.service';
import { ScormContentLauncherService } from './services/scorm-content-launcher.service';
import { ScormCorsMiddleware } from './middleware/scorm-cors.middleware';
import { ScormSession } from './entities/scorm-session.entity';
import { LessonProgress } from './entities/lesson-progress.entity';
import { CourseProgressSummary } from './entities/course-progress-summary.entity';
import { UnifiedCourseProgress } from './entities/unified-course-progress.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Course } from '../courses/entities/course.entity';
import { User } from '../users/entities/user.entity';
import { ExamsModule } from '../exams/exams.module';
import { RbacModule } from '../rbac/rbac.module';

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
    ExamsModule,
    RbacModule,
  ],
  controllers: [
    ScormProgressController,
    ScormReportingController,
    VideoProgressController,
    UnifiedProgressController,
    ScormApiController,
    ScormLauncherController,
  ],
  providers: [
    ScormProgressService,
    ScormReportingService,
    VideoAnalyticsService,
    UnifiedProgressService,
    ScormApiService,
    ScormContentLauncherService,
  ],
  exports: [
    ScormProgressService,
    ScormReportingService,
    VideoAnalyticsService,
    UnifiedProgressService,
    ScormApiService,
    ScormContentLauncherService,
  ],
})
export class ScormProgressModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply SCORM CORS middleware to all SCORM-related routes
    consumer.apply(ScormCorsMiddleware).forRoutes(
      // Use controller-based route matching instead of wildcards
      ScormApiController,
      ScormLauncherController,
      ScormProgressController,
    );
  }
}
