import { Module } from '@nestjs/common';
import { LearnerResourcesModule } from './resources/learner-resources.module';
import { LearnerCoursesModule } from './courses/learner-courses.module';

@Module({
  imports: [
    LearnerResourcesModule,
    LearnerCoursesModule,
  ],
  exports: [
    LearnerResourcesModule,
    LearnerCoursesModule,
  ],
})
export class LearnerModule {} 