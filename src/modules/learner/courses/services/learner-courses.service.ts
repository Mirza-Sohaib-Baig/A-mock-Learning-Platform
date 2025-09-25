import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Course } from '../../../courses/entities/course.entity';
import { User } from '../../../users/entities/user.entity';
import {
  UserCourseInteraction,
  CourseInteractionType,
} from '../entities/user-course-interaction.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../../courses/entities/course-enrollment.entity';
import {
  LearnerCoursesFilterDto,
  CourseTab,
} from '../dto/learner-courses-filter.dto';
import {
  LearnerCourseResponseDto,
  PaginatedLearnerCoursesResponseDto,
} from '../dto/learner-courses-response.dto';
import { CourseFavoriteResponseDto } from '../dto/course-favorite-response.dto';
import { SpacesService } from '../../../courses/services/spaces.service';

@Injectable()
export class LearnerCoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserCourseInteraction)
    private readonly userCourseInteractionRepository: Repository<UserCourseInteraction>,
    @InjectRepository(CourseEnrollment)
    private readonly courseEnrollmentRepository: Repository<CourseEnrollment>,
    private readonly spacesService: SpacesService,
  ) {}

  async findAllCourses(
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const {
      tab = CourseTab.ALL_AVAILABLE,
      page = 1,
      limit = 10,
      search,
      level,
      language,
      deliveryMode,
      instructorId,
      sortBy = 'dateCreated',
      sortOrder = 'DESC',
    } = filterDto;

    try {
      let queryBuilder: SelectQueryBuilder<Course>;

      // Route to appropriate method based on tab
      switch (tab) {
        case CourseTab.ENROLLED:
          if (!userId) {
            throw new Error('User ID required for enrolled courses');
          }
          return this.getEnrolledCourses(userId, filterDto);

        case CourseTab.POPULAR:
          return this.getPopularCourses(filterDto, userId);

        case CourseTab.TOP_RATED:
          return this.getTopRatedCourses(filterDto, userId);

        case CourseTab.FAVORITES:
          if (!userId) {
            throw new Error('User ID required for favorite courses');
          }
          return this.getUserFavoriteCourses(userId, filterDto);

        case CourseTab.ALL_AVAILABLE:
        default:
          queryBuilder = this.buildBaseQuery();
          break;
      }

      // Apply filters for all available courses
      this.applyFilters(queryBuilder, {
        search,
        level,
        language,
        deliveryMode,
        instructorId,
      });

      // Apply sorting
      this.applySorting(queryBuilder, sortBy, sortOrder);

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Execute query
      let courses: any[];
      try {
        courses = await queryBuilder.getMany();
      } catch (error) {
        courses = await queryBuilder.getRawMany();
      }

      // Transform to response DTOs
      let transformedCourses = courses.map((course) =>
        this.transformToResponseDto(course),
      );

      // If userId is provided, add favorite status to each course
      if (userId) {
        transformedCourses = await this.addFavoriteStatusToCourses(
          transformedCourses,
          userId,
        );
      }

      return {
        courses: transformedCourses,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };
    } catch (error) {
      console.error('Error in findAllCourses:', error);
      throw error;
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

  async findCoursesByInstructor(
    instructorId: string,
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    // Verify instructor exists
    const instructor = await this.userRepository.findOne({
      where: { userId: instructorId },
    });

    if (!instructor) {
      throw new NotFoundException(
        `Instructor with ID ${instructorId} not found`,
      );
    }

    // Create filter with instructor ID
    const filterWithInstructor = { ...filterDto, instructorId };
    return this.findAllCourses(filterWithInstructor, userId);
  }

  async getEnrolledCourses(
    userId: string,
    filterDto: LearnerCoursesFilterDto,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      level,
      language,
      deliveryMode,
      instructorId,
      sortBy = 'dateCreated',
      sortOrder = 'DESC',
    } = filterDto;

    try {
      const queryBuilder = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
        .leftJoin('course.enrollments', 'enrollment')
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
          'enrollment.enrollmentId',
          'enrollment.enrollmentStatus',
          'enrollment.enrollmentDate',
          'enrollment.progressPercentage',
        ])
        .where('enrollment.userId = :userId', { userId })
        .andWhere('enrollment.enrollmentStatus = :status', {
          status: EnrollmentStatus.ENROLLED,
        });

      // Apply filters
      this.applyFilters(queryBuilder, {
        search,
        level,
        language,
        deliveryMode,
        instructorId,
      });

      // Apply sorting
      this.applySorting(queryBuilder, sortBy, sortOrder);

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Execute query
      const courses = await queryBuilder.getRawAndEntities();

      // Transform to response DTOs with enrollment info
      let transformedCourses = courses.entities.map((course, index) => {
        const rawData = courses.raw[index];
        return this.transformToResponseDto(course, true, rawData);
      });

      // Add favorite status
      transformedCourses = await this.addFavoriteStatusToCourses(
        transformedCourses,
        userId,
      );

      return {
        courses: transformedCourses,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };
    } catch (error) {
      console.error('Error in getEnrolledCourses:', error);
      throw error;
    }
  }

  async getPopularCourses(
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      level,
      language,
      deliveryMode,
      instructorId,
      sortBy = 'enrollmentCount',
      sortOrder = 'DESC',
    } = filterDto;

    try {
      // Simple approach: Get all courses with instructor info
      const queryBuilder = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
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

      // Apply basic filters
      if (level) {
        queryBuilder.andWhere('course.level = :level', { level });
      }
      if (language) {
        queryBuilder.andWhere('course.language = :language', { language });
      }
      if (deliveryMode) {
        queryBuilder.andWhere('course.deliveryMode = :deliveryMode', {
          deliveryMode,
        });
      }
      if (instructorId && this.isValidUUID(instructorId)) {
        queryBuilder.andWhere('instructor.userId = :instructorId', {
          instructorId,
        });
      }

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Execute query
      const courses = await queryBuilder.getMany();

      // Transform to response DTOs
      let transformedCourses = courses.map((course) =>
        this.transformToResponseDto(course),
      );

      // If userId is provided, add favorite status to each course
      if (userId) {
        transformedCourses = await this.addFavoriteStatusToCourses(
          transformedCourses,
          userId,
        );
      }

      return {
        courses: transformedCourses,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };
    } catch (error) {
      console.error('Error in getPopularCourses:', error);
      throw error;
    }
  }

  async getTopRatedCourses(
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      level,
      language,
      deliveryMode,
      instructorId,
      sortBy = 'rating',
      sortOrder = 'DESC',
    } = filterDto;

    try {
      // Simple approach: Get all courses with instructor info
      const queryBuilder = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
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
      this.applyFilters(queryBuilder, {
        search,
        level,
        language,
        deliveryMode,
        instructorId,
      });

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Execute query
      const courses = await queryBuilder.getMany();

      // Transform to response DTOs
      let transformedCourses = courses.map((course) =>
        this.transformToResponseDto(course),
      );

      // If userId is provided, add favorite status to each course
      if (userId) {
        transformedCourses = await this.addFavoriteStatusToCourses(
          transformedCourses,
          userId,
        );
      }

      return {
        courses: transformedCourses,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };
    } catch (error) {
      console.error('Error in getTopRatedCourses:', error);
      throw error;
    }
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

  async toggleCourseFavorite(
    userId: string,
    courseId: string,
    metadata?: any,
  ): Promise<CourseFavoriteResponseDto> {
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

    // Check if favorite interaction already exists (active or inactive)
    const existingInteraction =
      await this.userCourseInteractionRepository.findOne({
        where: {
          userId,
          courseId,
          interactionType: CourseInteractionType.FAVORITE,
        },
      });

    // Debug logging
    console.log('Toggle favorite - User ID:', userId);
    console.log('Toggle favorite - Course ID:', courseId);
    console.log('Existing interaction found:', !!existingInteraction);
    if (existingInteraction) {
      console.log(
        'Existing interaction - ID:',
        existingInteraction.interactionId,
      );
      console.log(
        'Existing interaction - Active:',
        existingInteraction.isActive,
      );
    }

    if (existingInteraction) {
      if (existingInteraction.isActive) {
        // Remove from favorites (deactivate the interaction)
        console.log('Deactivating existing favorite interaction');
        await this.userCourseInteractionRepository.update(
          { interactionId: existingInteraction.interactionId },
          { isActive: false },
        );

        return {
          isFavorited: false,
          action: 'removed_from_favorites',
          courseId,
          userId,
          timestamp: new Date(),
        };
      } else {
        // Reactivate the existing interaction
        console.log('Reactivating existing favorite interaction');
        await this.userCourseInteractionRepository.update(
          { interactionId: existingInteraction.interactionId },
          {
            isActive: true,
            metadata: metadata || existingInteraction.metadata,
            updatedAt: new Date(),
          },
        );

        return {
          isFavorited: true,
          action: 'added_to_favorites',
          courseId,
          userId,
          timestamp: new Date(),
        };
      }
    } else {
      // Add to favorites (create new interaction)
      console.log('Creating new favorite interaction');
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

  async getCourseFavoriteStatus(
    userId: string,
    courseId: string,
  ): Promise<boolean> {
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

  async getUserFavoriteCourses(
    userId: string,
    filterDto: LearnerCoursesFilterDto,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      level,
      language,
      deliveryMode,
      instructorId,
      sortBy = 'dateCreated',
      sortOrder = 'DESC',
    } = filterDto;

    // First, get the favorite course IDs
    const favoriteInteractions =
      await this.userCourseInteractionRepository.find({
        where: {
          userId,
          interactionType: CourseInteractionType.FAVORITE,
          isActive: true,
        },
        select: ['courseId'],
      });

    if (favoriteInteractions.length === 0) {
      return {
        courses: [],
        page,
        limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      };
    }

    const favoriteCourseIds = favoriteInteractions.map(
      (interaction) => interaction.courseId,
    );

    // Now fetch the actual course data using the course repository
    const queryBuilder = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .where('course.courseId IN (:...courseIds)', {
        courseIds: favoriteCourseIds,
      });

    // Debug: Log the query and parameters
    console.log('Favorite course IDs:', favoriteCourseIds);
    console.log('Generated SQL:', queryBuilder.getSql());
    console.log('Query parameters:', queryBuilder.getParameters());

    // Apply filters for favorite courses
    this.applyFilters(queryBuilder, {
      search,
      level,
      language,
      deliveryMode,
      instructorId,
    });

    // Apply sorting for favorite courses
    this.applySorting(queryBuilder, sortBy, sortOrder);

    // Get total count for pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // Execute query - try both approaches
    let courses: any[];
    try {
      // First try getMany() for entity objects
      courses = await queryBuilder.getMany();
      console.log('Using getMany() - Entity objects for favorites');
    } catch (error) {
      console.log(
        'getMany() failed for favorites, falling back to getRawMany()',
      );
      // Fallback to raw data
      courses = await queryBuilder.getRawMany();
      console.log('Using getRawMany() - Raw data for favorites');
    }

    // Debug: Log the courses data
    console.log(
      'Courses data from favorites query (using course repository):',
      JSON.stringify(courses, null, 2),
    );

    // Additional debugging for the first course
    if (courses.length > 0) {
      console.log('First course object type:', typeof courses[0]);
      console.log('First course constructor:', courses[0].constructor.name);
      console.log('First course keys:', Object.keys(courses[0]));
      console.log('First course courseId field:', courses[0].courseId);
      console.log(
        'First course course_courseId field:',
        courses[0].course_courseId,
      );
      console.log(
        'First course course_course_id field:',
        courses[0].course_course_id,
      );
    }

    // Transform to response DTOs using the standard transformer
    let transformedCourses = courses.map((course) =>
      this.transformToResponseDto(course),
    );

    // Since these are already favorite courses, set isFavorited to true directly
    transformedCourses = transformedCourses.map((course) => ({
      ...course,
      isFavorited: true,
    }));

    // Debug: Log the transformed courses
    console.log(
      'Transformed courses from favorites:',
      JSON.stringify(transformedCourses, null, 2),
    );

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

  private async addFavoriteStatusToCourses(
    courses: LearnerCourseResponseDto[],
    userId: string,
  ): Promise<LearnerCourseResponseDto[]> {
    // Get all favorite course IDs for this user
    const favoriteInteractions =
      await this.userCourseInteractionRepository.find({
        where: {
          userId,
          interactionType: CourseInteractionType.FAVORITE,
          isActive: true,
        },
        select: ['courseId'],
      });

    const favoriteCourseIds = new Set(
      favoriteInteractions.map((interaction) => interaction.courseId),
    );

    // Debug logging
    console.log('User ID:', userId);
    console.log('Favorite course IDs:', Array.from(favoriteCourseIds));
    console.log(
      'Course IDs to check:',
      courses.map((c) => c.courseId),
    );
    console.log(
      'Courses with favorite status:',
      courses.map((course) => ({
        courseId: course.courseId,
        isFavorited: favoriteCourseIds.has(course.courseId),
      })),
    );

    // Add isFavorited property to each course
    return courses.map((course) => ({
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
    },
  ): void {
    const { search, level, language, deliveryMode, instructorId } = filters;

    if (search) {
      queryBuilder.andWhere(
        '(course.title ILIKE :search OR course.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (level) {
      queryBuilder.andWhere('course.level = :level', { level });
    }

    if (language) {
      queryBuilder.andWhere('course.language = :language', { language });
    }

    if (deliveryMode) {
      queryBuilder.andWhere('course.deliveryMode = :deliveryMode', {
        deliveryMode,
      });
    }

    // Only apply instructor filter if it's a valid UUID
    if (instructorId && this.isValidUUID(instructorId)) {
      queryBuilder.andWhere('instructor.userId = :instructorId', {
        instructorId,
      });
    }
  }

  private isValidUUID(uuid: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  private applySorting(
    queryBuilder: SelectQueryBuilder<Course>,
    sortBy: string,
    sortOrder: 'ASC' | 'DESC',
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

  public transformToResponseDto(
    course: any,
    isEnrolled: boolean = false,
    rawData?: any,
  ): LearnerCourseResponseDto {
    // Debug: Log the course object to see its structure
    console.log('Transforming course object:', JSON.stringify(course, null, 2));

    // Check if this is an entity object or raw data
    if (course.courseId && course.instructor) {
      // Entity object
      const result: LearnerCourseResponseDto = {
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
          userId: course.instructor.userId,
          firstName: course.instructor.firstName,
          lastName: course.instructor.lastName,
          email: course.instructor.email,
        },
        isFavorited: false, // Default to false for all courses
      };

      // Add enrollment information if available
      if (isEnrolled) {
        if (rawData) {
          // Use raw data for enrollment info
          result.enrollment = {
            enrollmentId: rawData.enrollment_enrollmentId,
            enrollmentStatus: rawData.enrollment_enrollmentStatus,
            enrollmentDate: rawData.enrollment_enrollmentDate,
            progressPercentage: rawData.enrollment_progressPercentage,
          };
        } else if (course.enrollments && course.enrollments.length > 0) {
          // Use entity enrollments if no raw data
          const enrollment = course.enrollments[0];
          result.enrollment = {
            enrollmentId: enrollment.enrollmentId,
            enrollmentStatus: enrollment.enrollmentStatus,
            enrollmentDate: enrollment.enrollmentDate,
            progressPercentage: enrollment.progressPercentage,
          };
        }
      }

      // Add rating information if available
      if (
        course.averageRating !== undefined &&
        course.ratingCount !== undefined
      ) {
        result.rating = {
          averageRating: parseFloat(course.averageRating) || 0,
          ratingCount: parseInt(course.ratingCount) || 0,
        };
      }

      // Add popularity information if available
      if (course.enrollmentCount !== undefined) {
        result.popularity = {
          enrollmentCount: parseInt(course.enrollmentCount) || 0,
        };
      }

      console.log(
        'Entity transformation result:',
        JSON.stringify(result, null, 2),
      );
      return result;
    } else {
      // Raw data from query
      const result: LearnerCourseResponseDto = {
        courseId: course.course_courseId || course.courseId,
        title: course.course_title || course.title,
        description: course.course_description || course.description,
        imageUrl: course.course_image_url || course.imageUrl,
        duration: course.course_duration || course.duration,
        level: course.course_level || course.level,
        language: course.course_language || course.language,
        deliveryMode: course.course_delivery_mode || course.deliveryMode,
        bucketUrl: course.course_bucket_url || course.bucketUrl,
        githubRepoUrl: course.course_github_repo_url || course.githubRepoUrl,
        dateCreated: course.course_date_created || course.dateCreated,
        updatedAt: course.course_updated_at || course.updatedAt,
        manifest: course.course_manifest || course.manifest,
        instructor: {
          userId: course.instructor_userId || course.instructor?.userId,
          firstName:
            course.instructor_firstName || course.instructor?.firstName,
          lastName: course.instructor_lastName || course.instructor?.lastName,
          email: course.instructor_email || course.instructor?.email,
        },
        isFavorited: false, // Default to false for all courses
      };

      // Add enrollment information if available
      if (
        isEnrolled &&
        (course.enrollment_enrollmentId || course.enrollmentId)
      ) {
        result.enrollment = {
          enrollmentId: course.enrollment_enrollmentId || course.enrollmentId,
          enrollmentStatus:
            course.enrollment_enrollmentStatus || course.enrollmentStatus,
          enrollmentDate:
            course.enrollment_enrollmentDate || course.enrollmentDate,
          progressPercentage:
            course.enrollment_progressPercentage || course.progressPercentage,
        };
      }

      // Add rating information if available
      if (
        course.averageRating !== undefined &&
        course.ratingCount !== undefined
      ) {
        result.rating = {
          averageRating: parseFloat(course.averageRating) || 0,
          ratingCount: parseInt(course.ratingCount) || 0,
        };
      }

      // Add popularity information if available
      if (course.enrollmentCount !== undefined) {
        result.popularity = {
          enrollmentCount: parseInt(course.enrollmentCount) || 0,
        };
      }

      console.log(
        'Raw data transformation result:',
        JSON.stringify(result, null, 2),
      );
      return result;
    }
  }

  private transformFavoritesDataToResponseDto(
    course: any,
  ): LearnerCourseResponseDto {
    // Debug: Log the course object to see its structure
    console.log(
      'Transforming favorites course object:',
      JSON.stringify(course, null, 2),
    );

    // Handle favorites data structure from user_course_interactions join
    const transformedCourse = {
      courseId:
        course.course_courseId || course.courseId || course.course?.courseId,
      title: course.course_title || course.title || course.course?.title,
      description:
        course.course_description ||
        course.description ||
        course.course?.description,
      imageUrl:
        course.course_imageUrl || course.imageUrl || course.course?.imageUrl,
      duration:
        course.course_duration || course.duration || course.course?.duration,
      level: course.course_level || course.level || course.course?.level,
      language:
        course.course_language || course.language || course.course?.language,
      deliveryMode:
        course.course_deliveryMode ||
        course.deliveryMode ||
        course.course?.deliveryMode,
      bucketUrl:
        course.course_bucketUrl || course.bucketUrl || course.course?.bucketUrl,
      githubRepoUrl:
        course.course_githubRepoUrl ||
        course.githubRepoUrl ||
        course.course?.githubRepoUrl,
      dateCreated:
        course.course_dateCreated ||
        course.dateCreated ||
        course.course?.dateCreated,
      updatedAt:
        course.course_updatedAt || course.updatedAt || course.course?.updatedAt,
      manifest:
        course.course_manifest || course.manifest || course.course?.manifest,
      instructor: {
        userId:
          course.instructor_userId ||
          course.instructor?.userId ||
          course.course?.instructor?.userId,
        firstName:
          course.instructor_firstName ||
          course.instructor?.firstName ||
          course.course?.instructor?.firstName,
        lastName:
          course.instructor_lastName ||
          course.instructor?.lastName ||
          course.course?.instructor?.lastName,
        email:
          course.instructor_email ||
          course.instructor?.email ||
          course.course?.instructor?.email,
      },
    };

    // Debug: Log the transformed course
    console.log(
      'Transformed course result:',
      JSON.stringify(transformedCourse, null, 2),
    );

    return transformedCourse;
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
    },
  ): void {
    const { search, level, language, deliveryMode, instructorId } = filters;

    if (search) {
      queryBuilder.andWhere(
        '(course.title ILIKE :search OR course.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (level) {
      queryBuilder.andWhere('course.level = :level', { level });
    }

    if (language) {
      queryBuilder.andWhere('course.language = :language', { language });
    }

    if (deliveryMode) {
      queryBuilder.andWhere('course.deliveryMode = :deliveryMode', {
        deliveryMode,
      });
    }

    if (instructorId && this.isValidUUID(instructorId)) {
      queryBuilder.andWhere('instructor.userId = :instructorId', {
        instructorId,
      });
    }
  }

  private applySortingForFavorites(
    queryBuilder: SelectQueryBuilder<UserCourseInteraction>,
    sortBy: string,
    sortOrder: 'ASC' | 'DESC',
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

  private buildBaseQuery(): SelectQueryBuilder<Course> {
    return this.courseRepository
      .createQueryBuilder('course')
      .leftJoin('course.instructor', 'instructor')
      .addSelect([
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
  }

  /**
   * Get a file from a course's DigitalOcean bucket (learner access)
   * This method bypasses the restrictive access control of the main courses service
   */
  async getCourseFile(
    courseId: string,
    filePath: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    // Find the course without access restrictions
    const course = await this.courseRepository.findOne({
      where: { courseId },
      select: ['courseId', 'bucketUrl'],
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(
      course.bucketUrl,
    );
    if (!bucketName) {
      throw new NotFoundException('Invalid course bucket URL format');
    }

    // Handle .html requests for video files by redirecting to .json
    if (filePath.endsWith('.html')) {
      const jsonPath = filePath.replace('.html', '.json');

      try {
        // First try to get the .json file
        return await this.spacesService.getFile(bucketName, jsonPath);
      } catch (error) {
        // If .json file doesn't exist, try the original .html path
        try {
          return await this.spacesService.getFile(bucketName, filePath);
        } catch (innerError) {
          // If both .json and .html files don't exist, throw NotFoundException
          if (innerError.name === 'FileNotFound') {
            throw new NotFoundException(`File not found: ${filePath}`);
          }
          throw innerError;
        }
      }
    }

    try {
      return await this.spacesService.getFile(bucketName, filePath);
    } catch (error) {
      // Handle specific error types
      if (error.name === 'FileNotFound') {
        throw new NotFoundException(`File not found: ${filePath}`);
      }
      if (error.name === 'BucketNotFound') {
        throw new NotFoundException(`Course bucket not found: ${bucketName}`);
      }
      // Re-throw other errors
      throw error;
    }
  }
}
