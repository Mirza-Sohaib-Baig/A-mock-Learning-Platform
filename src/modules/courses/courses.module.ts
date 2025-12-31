import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CoursesController } from './controllers/courses.controller';
import { UploadController } from './controllers/upload.controller';
import { CourseEnrollmentController } from './controllers/course-enrollment.controller';
import { AiCourseGenerationController } from './controllers/ai-course-generation.controller';
import { CourseCommentsController } from './controllers/course-comments.controller';
import { ScheduledCourseController } from './controllers/scheduled-course.controller';
import { CoursesService } from './services/courses.service';
import { SpacesService } from './services/spaces.service';
import { MuxService } from './services/mux.service';
import { CourseEnrollmentService } from './services/course-enrollment.service';
import { AiCourseGenerationService } from './services/ai-course-generation.service';
import { CourseCommentsService } from './services/course-comments.service';
import { ScheduledCourseService } from './services/scheduled-course.service';
import { Course } from './entities/course.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { CourseConversation } from './entities/course-conversation.entity';
import { ConversationMessage } from './entities/conversation-message.entity';
import { CourseContentSnapshot } from './entities/course-content-snapshot.entity';
import { CourseComment } from './entities/course-comment.entity';
import { CommentReply } from './entities/comment-reply.entity';
import { CommentLike } from './entities/comment-like.entity';
import { ScheduledCourse } from './entities/scheduled-course.entity';
import { CourseSession } from './entities/course-session.entity';
import { CourseCoachAssignment } from './entities/course-coach-assignment.entity';
import { User } from '../users/entities/user.entity';
import { UserOrganization } from '../organizations/entities/user-organization.entity';
import { Role } from '../roles/entities/role.entity';
import { CourseRepository } from './repositories/course.repository';
import { UploadChunkDto } from './dto/upload-chunk.dto';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';
import { ExamsModule } from '../exams/exams.module';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      CourseEnrollment,
      CourseConversation,
      ConversationMessage,
      CourseContentSnapshot,
      CourseComment,
      CommentReply,
      CommentLike,
      ScheduledCourse,
      CourseSession,
      CourseCoachAssignment,
      User,
      UserOrganization,
      UnifiedCourseProgress,
      Role,
    ]),
    ConfigModule,
    ExamsModule,
    RbacModule,
  ],
  controllers: [
    CoursesController,
    UploadController,
    CourseEnrollmentController,
    AiCourseGenerationController,
    CourseCommentsController,
    ScheduledCourseController,
  ],
  providers: [
    CoursesService,
    CourseEnrollmentService,
    SpacesService,
    MuxService,
    CourseRepository,
    AiCourseGenerationService,
    CourseCommentsService,
    ScheduledCourseService,
  ],
  exports: [
    CoursesService,
    CourseEnrollmentService,
    SpacesService,
    MuxService,
    TypeOrmModule,
    AiCourseGenerationService,
    CourseCommentsService,
    ScheduledCourseService,
  ],
})
export class CoursesModule {}
