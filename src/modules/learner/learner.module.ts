import { Module } from '@nestjs/common';
import { LearnerResourcesModule } from './resources/learner-resources.module';
import { LearnerCoursesModule } from './courses/learner-courses.module';
import { LearnerDashboardModule } from './learner-dashboard.module';

@Module({
  imports: [
    LearnerResourcesModule,
    LearnerCoursesModule,
    LearnerDashboardModule,
  ],
  exports: [
    LearnerResourcesModule,
    LearnerCoursesModule,
    LearnerDashboardModule,
  ],
})
export class LearnerModule {}
