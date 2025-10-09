import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CoursesController } from './controllers/courses.controller';
import { UploadController } from './controllers/upload.controller';
import { CourseEnrollmentController } from './controllers/course-enrollment.controller';
import { AiCourseGenerationController } from './controllers/ai-course-generation.controller';
import { CourseCommentsController } from './controllers/course-comments.controller';
import { CoursesService } from './services/courses.service';
import { SpacesService } from './services/spaces.service';
import { MuxService } from './services/mux.service';
import { CourseEnrollmentService } from './services/course-enrollment.service';
import { AiCourseGenerationService } from './services/ai-course-generation.service';
import { CourseCommentsService } from './services/course-comments.service';
import { Course } from './entities/course.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { CourseConversation } from './entities/course-conversation.entity';
import { ConversationMessage } from './entities/conversation-message.entity';
import { CourseContentSnapshot } from './entities/course-content-snapshot.entity';
import { CourseComment } from './entities/course-comment.entity';
import { CommentReply } from './entities/comment-reply.entity';
import { CommentLike } from './entities/comment-like.entity';
import { User } from '../users/entities/user.entity';
import { UserOrganization } from '../organizations/entities/user-organization.entity';
import { CourseRepository } from './repositories/course.repository';
import { UploadChunkDto } from './dto/upload-chunk.dto';
import { UnifiedCourseProgress } from '../scorm-progress/entities/unified-course-progress.entity';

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
      User,
      UserOrganization,
      UnifiedCourseProgress,
    ]),
    ConfigModule,
  ],
  controllers: [
    CoursesController,
    UploadController,
    CourseEnrollmentController,
    AiCourseGenerationController,
    CourseCommentsController,
  ],
  providers: [
    CoursesService,
    CourseEnrollmentService,
    SpacesService,
    MuxService,
    CourseRepository,
    AiCourseGenerationService,
    CourseCommentsService,
  ],
  exports: [
    CoursesService,
    CourseEnrollmentService,
    SpacesService,
    TypeOrmModule,
    AiCourseGenerationService,
    CourseCommentsService,
  ],
})
export class CoursesModule {}
