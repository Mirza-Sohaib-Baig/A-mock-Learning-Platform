import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CourseQuiz } from './entities/course-quiz.entity';
import { CourseQuizAttempt } from './entities/course-quiz-attempt.entity';
import { CourseQuizQuestionAttempt } from './entities/course-quiz-question-attempt.entity';
import { ScormQuizAttempt } from './entities/scorm-quiz-attempt.entity';
import { Course } from '../courses/entities/course.entity';
import { CourseQuizAttemptsController } from './controllers/course-quiz-attempts.controller';
import { CourseQuizzesController } from './controllers/course-quizzes.controller';
import { ScormQuizAttemptsController } from './controllers/scorm-quiz-attempts.controller';
import { CourseQuizAttemptsService } from './services/course-quiz-attempts.service';
import { CourseQuizzesService } from './services/course-quizzes.service';
import { ScormQuizAttemptsService } from './services/scorm-quiz-attempts.service';
import { QuestionLibrary } from '../question-library/entities/question-library.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { CoursesModule } from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CourseQuiz,
      CourseQuizAttempt,
      CourseQuizQuestionAttempt,
      ScormQuizAttempt,
      QuestionLibrary,
      CourseEnrollment,
      Course,
    ]),
    CoursesModule,
  ],
  controllers: [CourseQuizAttemptsController, CourseQuizzesController, ScormQuizAttemptsController],
  providers: [CourseQuizAttemptsService, CourseQuizzesService, ScormQuizAttemptsService],
  exports: [CourseQuizAttemptsService, TypeOrmModule],
})
export class CourseQuizzesModule {} 