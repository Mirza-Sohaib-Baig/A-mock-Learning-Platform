import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './controllers/users.controller';
import { UsersService } from './services/users.service';
import { User } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';
import { Role } from '../roles/entities/role.entity';
import { EmailService } from './services/email.service';
import { UserUtilsService } from './services/user-utils.service';

// Profile-related entities
import { UserProfile } from './entities/user-profile.entity';
import { CareerObjective } from './entities/career-objective.entity';
import { LearningGoal } from './entities/learning-goal.entity';
import { EmploymentHistory } from './entities/employment-history.entity';
import { ProfileQuestion } from './entities/profile-question.entity';
import { ProfileQuestionAnswer } from './entities/profile-question-answer.entity';

// Profile-related services
import { ProfileService } from './services/profile.service';
import { ProfileCompletionService } from './services/profile-completion.service';

// Profile controller
import { ProfileController } from './controllers/profile.controller';

// Attachments module for resume uploads
import { AttachmentsModule } from '../attachments/attachments.module';
import { RbacModule } from '../rbac/rbac.module';

// Additional entities for account data export and quick stats
import { Course } from '../courses/entities/course.entity';
import { CourseProgress } from '../learner/resources/entities/course-progress.entity';
import { UserCourseInteraction } from '../learner/courses/entities/user-course-interaction.entity';
import { ExamInstance } from '../exams/entities/exam-instance.entity';
import { UserOrganization } from '../organizations/entities/user-organization.entity';
import { Organization } from '../organizations/entities/organization.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserRepository,
      Role,
      // Profile entities
      UserProfile,
      CareerObjective,
      LearningGoal,
      EmploymentHistory,
      ProfileQuestion,
      ProfileQuestionAnswer,
      // Additional entities for account data export
      Course,
      CourseProgress,
      UserCourseInteraction,
      ExamInstance,
      UserOrganization,
      Organization,
    ]),
    AttachmentsModule,
    RbacModule,
  ],
  controllers: [UsersController, ProfileController],
  providers: [
    UsersService,
    UserRepository,
    EmailService,
    UserUtilsService,
    // Profile services
    ProfileService,
    ProfileCompletionService,
  ],
  exports: [
    UsersService,
    TypeOrmModule,
    UserRepository,
    EmailService,
    // Export profile services for other modules if needed
    ProfileService,
    ProfileCompletionService,
  ],
})
export class UsersModule {}
