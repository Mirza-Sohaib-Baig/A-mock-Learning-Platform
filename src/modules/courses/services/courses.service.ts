import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from '../entities/course.entity';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { CourseRepository } from '../repositories/course.repository';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    private readonly courseRepo: CourseRepository,
  ) {}

  async create(createCourseDto: CreateCourseDto): Promise<Course> {
    return this.courseRepo.create(createCourseDto);
  }

  async findAll(search?: string): Promise<Course[]> {
    return this.courseRepo.findAll(search);
  }

  async findOne(courseId: string): Promise<Course> {
    const course = await this.courseRepo.findOne(courseId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async update(courseId: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    const course = await this.findOne(courseId);
    
    const updatedCourse = await this.courseRepo.update(courseId, updateCourseDto);
    if (!updatedCourse) {
      throw new NotFoundException('Course not found');
    }
    return updatedCourse;
  }

  async remove(courseId: string): Promise<void> {
    const deleted = await this.courseRepo.delete(courseId);
    if (!deleted) {
      throw new NotFoundException('Course not found');
    }
  }
}