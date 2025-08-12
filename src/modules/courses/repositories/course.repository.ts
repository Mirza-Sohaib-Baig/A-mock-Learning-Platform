import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Course } from '../entities/course.entity';

@Injectable()
export class CourseRepository {
  constructor(
    @InjectRepository(Course)
    private readonly repository: Repository<Course>,
  ) { }

  async findAll(search?: string): Promise<Course[]> {
    const query = this.repository.createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor');

    if (search) {
      query.where(
        'course.title ILIKE :search OR course.description ILIKE :search',
        { search: `%${search}%` }
      );
    }

    return query.getMany();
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