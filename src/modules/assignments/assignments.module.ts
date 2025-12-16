import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssignmentsController } from './controllers/assignments.controller';
import { AssignmentsService } from './services/assignments.service';
import { AssignmentInstance } from './entities/assignment-instance.entity';
import { AttachmentsModule } from '../attachments/attachments.module';
import { CoursesModule } from '../courses/courses.module';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AssignmentInstance]),
    AttachmentsModule,
    CoursesModule,
    RbacModule,
  ],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
  exports: [AssignmentsService],
})
export class AssignmentsModule {}
