import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Course } from '../../../courses/entities/course.entity';
import { User } from '../../../users/entities/user.entity';
import { LearnerCoursesFilterDto } from '../dto/learner-courses-filter.dto';
import { LearnerCourseResponseDto, PaginatedLearnerCoursesResponseDto } from '../dto/learner-courses-response.dto';

@Injectable()
export class LearnerCoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAllCourses(filterDto: LearnerCoursesFilterDto): Promise<PaginatedLearnerCoursesResponseDto> {
    const { page = 1, limit = 10, search, level, language, deliveryMode, instructorId, sortBy = 'dateCreated', sortOrder = 'DESC' } = filterDto;

    // Create query builder
    const queryBuilder = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .select([
        'course.courseId',
        'course.title',
        'course.description',
        'course.imageUrl',
        'course.duration',
        'course.level',
        'course.language',
        'course.deliveryMode',
        'course.bucketUrl',
        'course.githubRepoUrl',
        'course.dateCreated',
        'course.updatedAt',
        'course.manifest',
        'instructor.userId',
        'instructor.firstName',
        'instructor.lastName',
        'instructor.email',
      ]);

    // Apply filters
    this.applyFilters(queryBuilder, { search, level, language, deliveryMode, instructorId });

    // Apply sorting
    this.applySorting(queryBuilder, sortBy, sortOrder);

    // Get total count for pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // Execute query
    const courses = await queryBuilder.getRawMany();

    // Transform to response DTOs
    const transformedCourses = courses.map(course => this.transformToResponseDto(course));

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return {
      courses: transformedCourses,
      page,
      limit,
      total,
      totalPages,
      hasNextPage,
      hasPrevPage,
    };
  }

  async findCourseById(courseId: string): Promise<LearnerCourseResponseDto> {
    const course = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .select([
        'course.courseId',
        'course.title',
        'course.description',
        'course.imageUrl',
        'course.duration',
        'course.level',
        'course.language',
        'course.deliveryMode',
        'course.bucketUrl',
        'course.githubRepoUrl',
        'course.dateCreated',
        'course.updatedAt',
        'course.manifest',
        'instructor.userId',
        'instructor.firstName',
        'instructor.lastName',
        'instructor.email',
      ])
      .where('course.courseId = :courseId', { courseId })
      .getRawOne();

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    return this.transformToResponseDto(course);
  }

  async findCoursesByInstructor(instructorId: string, filterDto: LearnerCoursesFilterDto): Promise<PaginatedLearnerCoursesResponseDto> {
    // Verify instructor exists
    const instructor = await this.userRepository.findOne({
      where: { userId: instructorId }
    });

    if (!instructor) {
      throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
    }

    // Create filter with instructor ID
    const filterWithInstructor = { ...filterDto, instructorId };
    return this.findAllCourses(filterWithInstructor);
  }

  async getCourseStats(): Promise<{
    totalCourses: number;
    coursesByLevel: Record<string, number>;
    coursesByLanguage: Record<string, number>;
    coursesByDeliveryMode: Record<string, number>;
  }> {
    const totalCourses = await this.courseRepository.count();

    const levelStats = await this.courseRepository
      .createQueryBuilder('course')
      .select('course.level, COUNT(*) as count')
      .groupBy('course.level')
      .getRawMany();

    const languageStats = await this.courseRepository
      .createQueryBuilder('course')
      .select('course.language, COUNT(*) as count')
      .groupBy('course.language')
      .getRawMany();

    const deliveryModeStats = await this.courseRepository
      .createQueryBuilder('course')
      .select('course.deliveryMode, COUNT(*) as count')
      .groupBy('course.deliveryMode')
      .getRawMany();

    return {
      totalCourses,
      coursesByLevel: this.transformStats(levelStats),
      coursesByLanguage: this.transformStats(languageStats),
      coursesByDeliveryMode: this.transformStats(deliveryModeStats),
    };
  }

  private applyFilters(
    queryBuilder: SelectQueryBuilder<Course>,
    filters: {
      search?: string;
      level?: string;
      language?: string;
      deliveryMode?: string;
      instructorId?: string;
    }
  ): void {
    const { search, level, language, deliveryMode, instructorId } = filters;

    if (search) {
      queryBuilder.andWhere(
        '(course.title ILIKE :search OR course.description ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (level) {
      queryBuilder.andWhere('course.level = :level', { level });
    }

    if (language) {
      queryBuilder.andWhere('course.language = :language', { language });
    }

    if (deliveryMode) {
      queryBuilder.andWhere('course.deliveryMode = :deliveryMode', { deliveryMode });
    }

    if (instructorId) {
      queryBuilder.andWhere('instructor.userId = :instructorId', { instructorId });
    }
  }

  private applySorting(
    queryBuilder: SelectQueryBuilder<Course>,
    sortBy: string,
    sortOrder: 'ASC' | 'DESC'
  ): void {
    const allowedSortFields = ['title', 'dateCreated', 'duration', 'level'];
    const field = allowedSortFields.includes(sortBy) ? sortBy : 'dateCreated';
    
    if (field === 'title') {
      queryBuilder.orderBy('course.title', sortOrder);
    } else if (field === 'duration') {
      queryBuilder.orderBy('course.duration', sortOrder);
    } else if (field === 'level') {
      queryBuilder.orderBy('course.level', sortOrder);
    } else {
      queryBuilder.orderBy('course.dateCreated', sortOrder);
    }
  }

  private transformToResponseDto(course: any): LearnerCourseResponseDto {
    return {
      courseId: course.course_courseId,
      title: course.course_title,
      description: course.course_description,
      imageUrl: course.course_imageUrl,
      duration: course.course_duration,
      level: course.course_level,
      language: course.course_language,
      deliveryMode: course.course_deliveryMode,
      bucketUrl: course.course_bucketUrl,
      githubRepoUrl: course.course_githubRepoUrl,
      dateCreated: course.course_dateCreated,
      updatedAt: course.course_updatedAt,
      manifest: course.course_manifest,
      instructor: {
        userId: course.instructor_userId,
        firstName: course.instructor_firstName,
        lastName: course.instructor_lastName,
        email: course.instructor_email,
      },
    };
  }

  private transformStats(stats: any[]): Record<string, number> {
    return stats.reduce((acc, stat) => {
      const key = stat.level || stat.language || stat.deliveryMode || 'Unknown';
      acc[key] = parseInt(stat.count);
      return acc;
    }, {});
  }
} 