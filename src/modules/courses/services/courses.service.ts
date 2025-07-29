import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { CourseRepository } from '../repositories/course.repository';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly courseRepo: CourseRepository,
  ) {}

  async create(createCourseDto: CreateCourseDto): Promise<Course> {
    // Extract instructorId from DTO
    const { instructorId, ...courseData } = createCourseDto;
    
    // Create course object
    const course = this.courseRepository.create(courseData);
    
    // If instructorId is provided, find and set the instructor
    if (instructorId) {
      const instructor = await this.userRepository.findOne({
        where: { userId: instructorId }
      });
      
      if (!instructor) {
        throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
      }
      
      course.instructor = instructor;
    }
    
    return this.courseRepository.save(course);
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
    
    // Extract instructorId from DTO
    const { instructorId, ...updateData } = updateCourseDto;
    
    // Create the update object with proper typing
    const updateObject: Partial<Course> = { ...updateData };
    
    // If instructorId is provided, find and set the instructor
    if (instructorId !== undefined) {
      if (instructorId) {
        const instructor = await this.userRepository.findOne({
          where: { userId: instructorId }
        });
        
        if (!instructor) {
          throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
        }
        
        updateObject.instructor = instructor;
      } else {
        // If instructorId is null/empty, remove the instructor
        updateObject.instructor = undefined;
      }
    }
    
    const updatedCourse = await this.courseRepo.update(courseId, updateObject);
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