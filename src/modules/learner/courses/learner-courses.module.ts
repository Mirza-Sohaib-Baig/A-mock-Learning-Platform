import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearnerCoursesController } from './controllers/learner-courses.controller';
import { LearnerCoursesService } from './services/learner-courses.service';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { UserCourseInteraction } from './entities/user-course-interaction.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { CoursesModule } from '../../courses/courses.module';
import { ExamsModule } from '../../exams/exams.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      User,
      UserCourseInteraction,
      CourseEnrollment,
    ]),
    CoursesModule,
    ExamsModule,
  ],
  controllers: [LearnerCoursesController],
  providers: [LearnerCoursesService],
  exports: [LearnerCoursesService],
})
export class LearnerCoursesModule {}
