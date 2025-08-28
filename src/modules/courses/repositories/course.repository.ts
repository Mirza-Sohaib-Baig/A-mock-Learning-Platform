import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Course } from '../entities/course.entity';
import { FindCoursesDto, SortOrder } from '../dto/find-courses.dto';

@Injectable()
export class CourseRepository {
  constructor(
    @InjectRepository(Course)
    private readonly repository: Repository<Course>,
  ) { }

  async findAll(params: FindCoursesDto): Promise<{ items: Course[]; total: number }> {
    const { search, page = 1, limit = 10, sortOrder = SortOrder.DESC } = params;
    
    const query = this.repository.createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor');

    if (search) {
      query.where(
        'course.title ILIKE :search OR course.description ILIKE :search',
        { search: `%${search}%` }
      );
    }

    // Order by creation date in descending order (newest first)
    query.orderBy('course.dateCreated', sortOrder);

    // Get total count for pagination
    const total = await query.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    query.skip(offset).take(limit);

    const items = await query.getMany();

    return { items, total };
  }

  async findOne(courseId: string): Promise<Course | null> {
    return this.repository.findOne({
      where: { courseId },
      relations: ['instructor'],
    });
  }

  async create(courseData: Partial<Course>): Promise<Course> {
    const course = this.repository.create(courseData);
    return this.repository.save(course);
  }

  async update(courseId: string, courseData: Partial<Course>): Promise<Course | null> {
    const result = await this.repository.update(courseId, courseData);
    if (result.affected === 0) {
      return null;
    }
    return this.findOne(courseId);
  }

  async delete(courseId: string): Promise<boolean> {
    const result = await this.repository.delete(courseId);
    return (result.affected ?? 0) > 0;
  }
}