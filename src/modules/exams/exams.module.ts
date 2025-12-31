import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamsController } from './controllers/exams.controller';
import { QuestionCategoriesController } from './controllers/question-categories.controller';
import { ExamsService } from './services/exams.service';
import { AssessmentTrackingService } from './services/assessment-tracking.service';
import { Exam } from './entities/exam.entity';
import { ExamQuestion } from './entities/exam-question.entity';
import { ExamRubric } from './entities/exam-rubric.entity';
import { ExamTimeslot } from './entities/exam-timeslot.entity';
import { ExamBooking } from './entities/exam-booking.entity';
import { ExamInstance } from './entities/exam-instance.entity';
import { ExamAttempt } from './entities/exam-attempt.entity';
import { CourseProgress } from '../learner/resources/entities/course-progress.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { Course } from '../courses/entities/course.entity';
import { QuestionLibraryModule } from '../question-library/question-library.module';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Exam,
      ExamQuestion,
      ExamRubric,
      ExamTimeslot,
      ExamBooking,
      ExamInstance,
      ExamAttempt,
      CourseProgress,
      CourseEnrollment,
      Course,
    ]),
    QuestionLibraryModule,
    RbacModule,
  ],
  controllers: [ExamsController, QuestionCategoriesController],
  providers: [ExamsService, AssessmentTrackingService],
  exports: [ExamsService, AssessmentTrackingService],
})
export class ExamsModule {}
