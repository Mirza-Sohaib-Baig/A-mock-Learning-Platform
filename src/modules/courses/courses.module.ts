import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CoursesController } from './controllers/courses.controller';
import { UploadController } from './controllers/upload.controller';
import { CoursesService } from './services/courses.service';
import { SpacesService } from './services/spaces.service';
import { MuxService } from './services/mux.service';
import { Course } from './entities/course.entity';
import { User } from '../users/entities/user.entity';
import { CourseRepository } from './repositories/course.repository';
import { UploadChunkDto } from './dto/upload-chunk.dto';

@Module({
  imports: [
    TypeOrmModule.forFeature([Course, User]),
    ConfigModule,
  ],
  controllers: [CoursesController, UploadController],
  providers: [CoursesService, SpacesService, MuxService, CourseRepository],
  exports: [CoursesService, SpacesService, TypeOrmModule],
})
export class CoursesModule {}