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
    // Check if public course ID already exists
    const existingCourse = await this.courseRepo.findByPublicId(createCourseDto.publicCourseId);
    if (existingCourse) {
      throw new ConflictException('Course with this public ID already exists');
    }

    return this.courseRepo.create(createCourseDto);
  }

  async findAll(): Promise<Course[]> {
    return this.courseRepo.findAll();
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
    
    // Check if public course ID is being updated and if it already exists
    if (updateCourseDto.publicCourseId && updateCourseDto.publicCourseId !== course.publicCourseId) {
      const existingCourse = await this.courseRepo.findByPublicId(updateCourseDto.publicCourseId);
      if (existingCourse) {
        throw new ConflictException('Course with this public ID already exists');
      }
    }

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

  async findByPublicId(publicCourseId: string): Promise<Course> {
    const course = await this.courseRepo.findByPublicId(publicCourseId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async updateByPublicId(publicCourseId: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    const course = await this.findByPublicId(publicCourseId);
    
    // Check if public course ID is being updated and if it already exists
    if (updateCourseDto.publicCourseId && updateCourseDto.publicCourseId !== course.publicCourseId) {
      const existingCourse = await this.courseRepo.findByPublicId(updateCourseDto.publicCourseId);
      if (existingCourse) {
        throw new ConflictException('Course with this public ID already exists');
      }
    }

    const updatedCourse = await this.courseRepo.update(course.courseId, updateCourseDto);
    if (!updatedCourse) {
      throw new NotFoundException('Course not found');
    }
    return updatedCourse;
  }

  async removeByPublicId(publicCourseId: string): Promise<void> {
    const course = await this.findByPublicId(publicCourseId);
    const deleted = await this.courseRepo.delete(course.courseId);
    if (!deleted) {
      throw new NotFoundException('Course not found');
    }
  }
}