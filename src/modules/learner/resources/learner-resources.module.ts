import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearnerResourcesController } from './controllers/learner-resources.controller';
import { LearnerResourcesService } from './services/learner-resources.service';
import { UserResourceInteraction } from './entities/user-resource-interaction.entity';
import { Resource } from '../../resources/entities/resource.entity';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Category } from '../../categories/entities/category.entity';
import { Attachment } from '../../attachments/entities/attachment.entity';
import { AttachmentsModule } from '../../attachments/attachments.module';
import { CourseProgress } from './entities/course-progress.entity';
import { RbacModule } from '../../rbac/rbac.module';
import { CoursesModule } from '../../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserResourceInteraction,
      Resource,
      User,
      Course,
      Category,
      Attachment,
      CourseProgress,
    ]),
    AttachmentsModule,
    RbacModule,
    CoursesModule, // Import to use SpacesService
  ],
  controllers: [LearnerResourcesController],
  providers: [LearnerResourcesService],
  exports: [LearnerResourcesService],
})
export class LearnerResourcesModule {}
