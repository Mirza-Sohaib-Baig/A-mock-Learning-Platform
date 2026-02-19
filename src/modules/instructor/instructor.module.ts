import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InstructorDashboardController } from './controllers/instructor-dashboard.controller';
import { InstructorDashboardService } from './services/instructor-dashboard.service';
import { Course } from '../courses/entities/course.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { CourseCoachAssignment } from '../courses/entities/course-coach-assignment.entity';
import { CourseSession } from '../courses/entities/course-session.entity';
import { ScheduledCourse } from '../courses/entities/scheduled-course.entity';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';
import { Event } from '../events/entities/event.entity';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { UserOrganization } from '../organizations/entities/user-organization.entity';
import { ExamInstance } from '../exams/entities/exam-instance.entity';
import { Exam } from '../exams/entities/exam.entity';
import { ScormQuizAttempt } from '../course-quizzes/entities/scorm-quiz-attempt.entity';
import { AssignmentInstance } from '../assignments/entities/assignment-instance.entity';
import { RbacModule } from '../rbac/rbac.module';
import { CoursesModule } from '../courses/courses.module';
import { LearnerDashboardModule } from '../learner/learner-dashboard.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      CourseEnrollment,
      CourseCoachAssignment,
      CourseSession,
      ScheduledCourse,
      UnifiedCourseProgress,
      Event,
      User,
      Role,
      UserOrganization,
      ExamInstance,
      Exam,
      ScormQuizAttempt,
      AssignmentInstance,
    ]),
    RbacModule,
    CoursesModule,
    LearnerDashboardModule,
  ],
  controllers: [InstructorDashboardController],
  providers: [InstructorDashboardService],
  exports: [InstructorDashboardService],
})
export class InstructorModule {}

