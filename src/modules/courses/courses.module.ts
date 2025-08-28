import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CoursesController } from './controllers/courses.controller';
import { UploadController } from './controllers/upload.controller';
import { CourseEnrollmentController } from './controllers/course-enrollment.controller';
import { CoursesService } from './services/courses.service';
import { SpacesService } from './services/spaces.service';
import { MuxService } from './services/mux.service';
import { CourseEnrollmentService } from './services/course-enrollment.service';
import { Course } from './entities/course.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { User } from '../users/entities/user.entity';
import { CourseRepository } from './repositories/course.repository';
import { UploadChunkDto } from './dto/upload-chunk.dto';

@Module({
  imports: [
    TypeOrmModule.forFeature([Course, CourseEnrollment, User]),
    ConfigModule,
  ],
  controllers: [CoursesController, UploadController, CourseEnrollmentController],
  providers: [CoursesService, CourseEnrollmentService, SpacesService, MuxService, CourseRepository],
  exports: [CoursesService, CourseEnrollmentService, SpacesService, TypeOrmModule],
})
export class CoursesModule {}