import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Course } from '../../../courses/entities/course.entity';
import { User } from '../../../users/entities/user.entity';
import { UserCourseInteraction, CourseInteractionType } from '../entities/user-course-interaction.entity';
import { LearnerCoursesFilterDto } from '../dto/learner-courses-filter.dto';
import { LearnerCourseResponseDto, PaginatedLearnerCoursesResponseDto } from '../dto/learner-courses-response.dto';
import { CourseFavoriteResponseDto } from '../dto/course-favorite-response.dto';

@Injectable()
export class LearnerCoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserCourseInteraction)
    private readonly userCourseInteractionRepository: Repository<UserCourseInteraction>,
  ) {}

  async findAllCourses(filterDto: LearnerCoursesFilterDto, userId?: string): Promise<PaginatedLearnerCoursesResponseDto> {
    const { page = 1, limit = 10, search, level, language, deliveryMode, instructorId, sortBy = 'dateCreated', sortOrder = 'DESC' } = filterDto;

    try {
      // Create query builder
      const queryBuilder = this.courseRepository
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.instructor', 'instructor');

      // Apply filters
      this.applyFilters(queryBuilder, { search, level, language, deliveryMode, instructorId });

      // Apply sorting
      this.applySorting(queryBuilder, sortBy, sortOrder);

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

            // Execute query - try both approaches for favorites
      let courses: any[];
      try {
        // First try getMany() for entity objects
        courses = await queryBuilder.getMany();
        console.log('Using getMany() - Entity objects for favorites');
      } catch (error) {
        console.log('getMany() failed for favorites, falling back to getRawMany()');
        // Fallback to raw data
        courses = await queryBuilder.getRawMany();
        console.log('Using getRawMany() - Raw data for favorites');
      }

      // Debug: Log the courses data
      console.log('Courses data from favorites query:', JSON.stringify(courses, null, 2));

      // Transform to response DTOs
      let transformedCourses = courses.map(course => this.transformToResponseDto(course));

      // If userId is provided, add favorite status to each course
      if (userId) {
        transformedCourses = await this.addFavoriteStatusToCourses(transformedCourses, userId);
      }

      // Debug: Log the transformed courses
      console.log('Transformed courses:', JSON.stringify(transformedCourses, null, 2));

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
    } catch (error) {
      console.error('Error in findAllCourses:', error);
      throw new Error(`Failed to fetch courses: ${error.message}`);
    }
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

  async findCoursesByInstructor(instructorId: string, filterDto: LearnerCoursesFilterDto, userId?: string): Promise<PaginatedLearnerCoursesResponseDto> {
    // Verify instructor exists
    const instructor = await this.userRepository.findOne({
      where: { userId: instructorId }
    });

    if (!instructor) {
      throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
    }

    // Create filter with instructor ID
    const filterWithInstructor = { ...filterDto, instructorId };
    return this.findAllCourses(filterWithInstructor, userId);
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

  async toggleCourseFavorite(userId: string, courseId: string, metadata?: any): Promise<CourseFavoriteResponseDto> {
    // Check if course exists
    const course = await this.courseRepository.findOne({ where: { courseId } });
    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Check if user exists
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Check if favorite interaction already exists
    const existingInteraction = await this.userCourseInteractionRepository.findOne({
      where: {
        userId,
        courseId,
        interactionType: CourseInteractionType.FAVORITE,
        isActive: true,
      },
    });

    if (existingInteraction) {
      // Remove from favorites (deactivate the interaction)
      await this.userCourseInteractionRepository.update(
        { interactionId: existingInteraction.interactionId },
        { isActive: false }
      );

      return {
        isFavorited: false,
        action: 'removed_from_favorites',
        courseId,
        userId,
        timestamp: new Date(),
      };
    } else {
      // Add to favorites
      const newInteraction = this.userCourseInteractionRepository.create({
        userId,
        courseId,
        interactionType: CourseInteractionType.FAVORITE,
        isActive: true,
        metadata,
      });

      await this.userCourseInteractionRepository.save(newInteraction);

      return {
        isFavorited: true,
        action: 'added_to_favorites',
        courseId,
        userId,
        timestamp: new Date(),
      };
    }
  }

  async getCourseFavoriteStatus(userId: string, courseId: string): Promise<boolean> {
    const interaction = await this.userCourseInteractionRepository.findOne({
      where: {
        userId,
        courseId,
        interactionType: CourseInteractionType.FAVORITE,
        isActive: true,
      },
    });

    return !!interaction;
  }

  async getUserFavoriteCourses(userId: string, filterDto: LearnerCoursesFilterDto): Promise<PaginatedLearnerCoursesResponseDto> {
    const { page = 1, limit = 10, search, level, language, deliveryMode, instructorId, sortBy = 'dateCreated', sortOrder = 'DESC' } = filterDto;

    // Create query builder for favorite courses
    const queryBuilder = this.userCourseInteractionRepository
      .createQueryBuilder('interaction')
      .leftJoinAndSelect('interaction.course', 'course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .where('interaction.userId = :userId', { userId })
      .andWhere('interaction.interactionType = :interactionType', { interactionType: CourseInteractionType.FAVORITE })
      .andWhere('interaction.isActive = :isActive', { isActive: true })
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

    // Apply filters for favorite courses
    this.applyFiltersForFavorites(queryBuilder, { search, level, language, deliveryMode, instructorId });

    // Apply sorting for favorite courses
    this.applySortingForFavorites(queryBuilder, sortBy, sortOrder);

    // Get total count for pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // Execute query
    const courses = await queryBuilder.getRawMany();

    // Debug: Log the courses data
    console.log('Courses data from favorites query:', JSON.stringify(courses, null, 2));

    // Transform to response DTOs
    let transformedCourses = courses.map(course => this.transformToResponseDto(course));

    // Since these are already favorite courses, set isFavorited to true directly
    transformedCourses = transformedCourses.map(course => ({
      ...course,
      isFavorited: true,
    }));

    // Debug: Log the transformed courses
    console.log('Transformed courses from favorites:', JSON.stringify(transformedCourses, null, 2));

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

  private async addFavoriteStatusToCourses(courses: LearnerCourseResponseDto[], userId: string): Promise<LearnerCourseResponseDto[]> {
    // Get all favorite course IDs for this user
    const favoriteInteractions = await this.userCourseInteractionRepository.find({
      where: {
        userId,
        interactionType: CourseInteractionType.FAVORITE,
        isActive: true,
      },
      select: ['courseId'],
    });

    const favoriteCourseIds = new Set(favoriteInteractions.map(interaction => interaction.courseId));

    // Debug logging
    console.log('User ID:', userId);
    console.log('Favorite course IDs:', Array.from(favoriteCourseIds));
    console.log('Course IDs to check:', courses.map(c => c.courseId));
    console.log('Courses with favorite status:', courses.map(course => ({
      courseId: course.courseId,
      isFavorited: favoriteCourseIds.has(course.courseId)
    })));

    // Add isFavorited property to each course
    return courses.map(course => ({
      ...course,
      isFavorited: favoriteCourseIds.has(course.courseId),
    }));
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

    // Only apply instructor filter if it's a valid UUID
    if (instructorId && this.isValidUUID(instructorId)) {
      queryBuilder.andWhere('instructor.userId = :instructorId', { instructorId });
    }
  }

  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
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

  public transformToResponseDto(course: any): LearnerCourseResponseDto {
    // Debug: Log the course object to see its structure
    console.log('Transforming course object:', JSON.stringify(course, null, 2));
    
    // Handle both entity objects and raw data
    if (course.courseId) {
      // This is an entity object
      return {
        courseId: course.courseId,
        title: course.title,
        description: course.description,
        imageUrl: course.imageUrl,
        duration: course.duration,
        level: course.level,
        language: course.language,
        deliveryMode: course.deliveryMode,
        bucketUrl: course.bucketUrl,
        githubRepoUrl: course.githubRepoUrl,
        dateCreated: course.dateCreated,
        updatedAt: course.updatedAt,
        manifest: course.manifest,
        instructor: {
          userId: course.instructor?.userId,
          firstName: course.instructor?.firstName,
          lastName: course.instructor?.lastName,
          email: course.instructor?.email,
        },
      };
    } else {
      // This is raw data from getRawMany()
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
  }

  private transformStats(stats: any[]): Record<string, number> {
    return stats.reduce((acc, stat) => {
      const key = stat.level || stat.language || stat.deliveryMode || 'Unknown';
      acc[key] = parseInt(stat.count);
      return acc;
    }, {});
  }

  private applyFiltersForFavorites(
    queryBuilder: SelectQueryBuilder<UserCourseInteraction>,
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

    if (instructorId && this.isValidUUID(instructorId)) {
      queryBuilder.andWhere('instructor.userId = :instructorId', { instructorId });
    }
  }

  private applySortingForFavorites(
    queryBuilder: SelectQueryBuilder<UserCourseInteraction>,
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
} 