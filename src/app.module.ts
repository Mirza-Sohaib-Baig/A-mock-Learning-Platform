import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './modules/users/users.module';
import { typeOrmConfig } from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';
import { CoursesModule } from './modules/courses/courses.module';
import { JwtModule } from '@nestjs/jwt';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { ExamsModule } from './modules/exams/exams.module';
import { QuestionLibraryModule } from './modules/question-library/question-library.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { AttachmentsModule } from './modules/attachments/attachments.module';
import { LearnerModule } from './modules/learner/learner.module';
import { AiModule } from './modules/ai/ai.module';
import { CourseQuizzesModule } from './modules/course-quizzes/course-quizzes.module';
import { ScormProgressModule } from './modules/scorm-progress/scorm-progress.module';
import { AssignmentsModule } from './modules/assignments/assignments.module';
import { AdminModule } from './modules/admin/admin.module';
import { ScormImportModule } from './modules/scorm-import/scorm-import.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { RQResilienceModule } from './modules/rq-resilience/rq-resilience.module';
import { RriLandingPageModule } from './modules/rri-landing-page/rri-landing-page.module';
import { LandingModule } from './modules/landing/landing.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { ReportsModule } from './modules/reports/reports.module';
import { EventsModule } from './modules/events/events.module';
import { SupportModule } from './modules/support/support.module';
import { MeetingsModule } from './modules/meetings/meetings.module';
import { CaseManagementModule } from './modules/case-management/case-management.module';
import { CommonModule } from './common/common.module';
import { InstructorModule } from './modules/instructor/instructor.module';
import { CoachModule } from './modules/coach/coach.module';

@Module({
  imports: [
    CommonModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot(typeOrmConfig),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 10, // 10 requests per minute
      },
    ]),
    UsersModule,
    AuthModule,
    CoursesModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your_secret_key',
      signOptions: { expiresIn: '2h' }, // Fixed: Consistent with auth.service.ts
    }),
    RolesModule,
    PermissionsModule,
    QuestionLibraryModule, // added QuestionLibraryModule
    ExamsModule, // Added ExamsModule
    ResourcesModule, // Added ResourcesModule
    CategoriesModule, // Added CategoriesModule
    AttachmentsModule, // Added AttachmentsModule
    LearnerModule, // Added LearnerModule
    AiModule, // Added AiModule
    CourseQuizzesModule, // Added CourseQuizzesModule
    ScormProgressModule, // Added ScormProgressModule
    AssignmentsModule, // Added AssignmentsModule
    AdminModule, // Added AdminModule
    ScormImportModule, // Added ScormImportModule
    OrganizationsModule, // Added OrganizationsModule
    RQResilienceModule, // Added RQResilienceModule
    RriLandingPageModule, // Added RriLandingPageModule
    LandingModule, // Main Stellar-Learn landing page (contact form)
    ReportsModule, // Added ReportsModule
    EventsModule, // Added EventsModule
    SupportModule, // Added SupportModule
    MeetingsModule, // Added MeetingsModule
    CaseManagementModule, // Added CaseManagementModule
    InstructorModule, // Added InstructorModule
    CoachModule, // Added CoachModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
