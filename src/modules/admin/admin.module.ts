import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './controllers/admin.controller';
import { AdminService } from './services/admin.service';
import { User } from '../users/entities/user.entity';
import { Course } from '../courses/entities/course.entity';
import { Exam } from '../exams/entities/exam.entity';
import { Resource } from '../resources/entities/resource.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { ExamInstance } from '../exams/entities/exam-instance.entity';
import { CourseQuizAttempt } from '../course-quizzes/entities/course-quiz-attempt.entity';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';
import { Case } from '../case-management/entities/case.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { Role } from '../roles/entities/role.entity';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Course,
      Exam,
      Resource,
      CourseEnrollment,
      ExamInstance,
      CourseQuizAttempt,
      UnifiedCourseProgress,
      Case,
      Organization,
      Role,
    ]),
    RbacModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
