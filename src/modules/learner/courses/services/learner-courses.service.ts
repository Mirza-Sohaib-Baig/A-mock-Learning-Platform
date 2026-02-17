import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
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
import { TenantFilterUtils } from '../../../../common/utils/tenant-filter.utils';
import { ExamsService } from '../../../exams/services/exams.service';
import { UnifiedProgressService } from '../../../scorm-progress/services/unified-progress.service';
import {
  UnifiedCourseProgress,
  UnifiedCompletionStatus,
} from '../../../scorm-progress/entities/unified-course-progress.entity';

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
    @InjectRepository(UnifiedCourseProgress)
    private readonly unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    private readonly spacesService: SpacesService,
    private readonly examsService: ExamsService,
    private readonly unifiedProgressService: UnifiedProgressService,
  ) {}

  /**
   * Resolve course imageUrl to a full SAS URL when it's a blob path in our course-images container.
   * If imageUrl is an external URL (starts with http), return as-is.
   * For blob paths: returns full SAS URL; on SAS failure falls back to full blob URL (same format as bucketUrl).
   * Never returns the raw path (e.g. "courseId/course-cover.jpg").
   */
  private async resolveCourseImageUrl(
    imageUrl: string | null | undefined,
  ): Promise<string | null> {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
    const containerName =
      this.spacesService.getCourseImagesContainerName();
    try {
      const sasUrl = await this.spacesService.getDownloadUrl(
        containerName,
        imageUrl,
        31536000, // 1 year
      );
      if (sasUrl?.startsWith('http')) return sasUrl;
    } catch {
      // ignore
    }
    // Fallback: always return full blob URL so response never contains raw path
    return this.spacesService.generateBlobUrl(containerName, imageUrl);
  }

  /**
   * Resolve imageUrl to full SAS/blob URL for each course. Overwrite imageUrl so raw path never appears in response.
   */
  private async resolveImageUrlsInCourses(
    courses: LearnerCourseResponseDto[],
  ): Promise<LearnerCourseResponseDto[]> {
    const resolved = await Promise.all(
      courses.map(async (c) => {
        const resolvedUrl = await this.resolveCourseImageUrl(c.imageUrl);
        // Build new object so imageUrl is always the resolved URL (never the stored path)
        return Object.assign({}, c, { imageUrl: resolvedUrl ?? null });
      }),
    );
    return resolved;
  }

  async findAllCourses(
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
    user?: any,
    activeOrganizationIdHeader?: string,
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

    // Resolve single active org: header if valid, else first user org (so only active org data is returned)
    const activeOrgId = user
      ? TenantFilterUtils.getActiveOrganizationId(
          user,
          activeOrganizationIdHeader,
        )
      : null;

    try {
      let queryBuilder: SelectQueryBuilder<Course>;

      // Route to appropriate method based on tab
      switch (tab) {
        case CourseTab.ENROLLED:
          if (!userId) {
            throw new Error('User ID required for enrolled courses');
          }
          return this.getEnrolledCourses(
            userId,
            filterDto,
            user,
            activeOrgId ?? undefined,
          );

        case CourseTab.POPULAR:
          return this.getPopularCourses(
            filterDto,
            userId,
            user,
            activeOrgId ?? undefined,
          );

        case CourseTab.TOP_RATED:
          return this.getTopRatedCourses(
            filterDto,
            userId,
            user,
            activeOrgId ?? undefined,
          );

        case CourseTab.FAVORITES:
          if (!userId) {
            throw new Error('User ID required for favorite courses');
          }
          return this.getUserFavoriteCourses(
            userId,
            filterDto,
            user,
            activeOrgId ?? undefined,
          );

        case CourseTab.ALL_AVAILABLE:
        default:
          queryBuilder = this.buildBaseQuery(user, activeOrgId ?? undefined);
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

      // Resolve imageUrl to full SAS/blob URL last so it is never overwritten
      transformedCourses = await this.resolveImageUrlsInCourses(
        transformedCourses,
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
      console.error('Error in findAllCourses:', error);
      throw error;
    }
  }

  async findCourseById(
    courseId: string,
    userId?: string,
  ): Promise<LearnerCourseResponseDto> {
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

    const transformed = this.transformToResponseDto(course);

    // Resolve imageUrl to full SAS URL
    transformed.imageUrl = await this.resolveCourseImageUrl(
      transformed.imageUrl,
    );

    // Add isLocked to manifest if userId is provided
    if (userId && transformed.manifest) {
      transformed.manifest = await this.addLockStatusToManifest(
        courseId,
        userId,
        transformed.manifest,
      );
    }

    return transformed;
  }

  /**
   * Calculate lock status for modules, lessons, and files
   * Lock logic:
   * - If pre-assessment not completed, everything is locked
   * - If previous lesson not completed, current lesson is locked
   * - If previous module not completed, current module is locked
   */
  private async calculateLockStatus(
    courseId: string,
    userId: string,
    manifest: any,
  ): Promise<{
    moduleLocks: Map<string, boolean>;
    lessonLocks: Map<string, boolean>;
    fileLocks: Map<string, boolean>;
  }> {
    const moduleLocks = new Map<string, boolean>();
    const lessonLocks = new Map<string, boolean>();
    const fileLocks = new Map<string, boolean>();

    // Check pre-assessment completion
    const hasCompletedPreAssessment =
      await this.examsService.hasCompletedPreAssessment(userId, courseId);

    // If pre-assessment not completed, lock everything
    if (!hasCompletedPreAssessment) {
      manifest.modules?.forEach((module: any) => {
        moduleLocks.set(module.slug, true);
        module.lessons?.forEach((lesson: any) => {
          lessonLocks.set(lesson.slug, true);
          lesson.files?.forEach((file: any) => {
            fileLocks.set(
              file.path || `${module.slug}/${lesson.slug}/${file.title}`,
              true,
            );
          });
        });
      });
      return { moduleLocks, lessonLocks, fileLocks };
    }

    // Get user's progress
    const unifiedProgress = await this.unifiedProgressRepository.findOne({
      where: { courseId, userId },
    });

    // Process modules sequentially
    let previousModuleCompleted = true;
    for (const module of manifest.modules || []) {
      // Lock module if previous module not completed
      const isModuleLocked = !previousModuleCompleted;
      moduleLocks.set(module.slug, isModuleLocked);

      // Process lessons sequentially within module
      let previousLessonCompleted = previousModuleCompleted;
      for (const lesson of module.lessons || []) {
        const lessonProgress = unifiedProgress?.getLessonProgress(
          lesson.slug,
          module.slug,
        );

        // Check if lesson is completed
        const isLessonCompleted =
          lessonProgress?.completionStatus ===
          UnifiedCompletionStatus.COMPLETED;

        // Lock lesson if previous lesson not completed or module is locked
        const isLessonLocked = isModuleLocked || !previousLessonCompleted;
        lessonLocks.set(lesson.slug, isLessonLocked);

        // Lock all files in lesson if lesson is locked
        for (const file of lesson.files || []) {
          const fileKey =
            file.path || `${module.slug}/${lesson.slug}/${file.title}`;
          fileLocks.set(fileKey, isLessonLocked);
        }

        // Update previous lesson status
        previousLessonCompleted = isLessonCompleted;
      }

      // Check if all lessons in module are completed
      const allLessonsCompleted = (module.lessons || []).every(
        (lesson: any) => {
          const lessonProgress = unifiedProgress?.getLessonProgress(
            lesson.slug,
            module.slug,
          );
          return (
            lessonProgress?.completionStatus ===
            UnifiedCompletionStatus.COMPLETED
          );
        },
      );

      // Update previous module status
      previousModuleCompleted = allLessonsCompleted;
    }

    return { moduleLocks, lessonLocks, fileLocks };
  }

  /**
   * Add isLocked fields to manifest
   */
  private async addLockStatusToManifest(
    courseId: string,
    userId: string | undefined,
    manifest: any,
  ): Promise<any> {
    if (!userId || !manifest || !manifest.modules) {
      // If no user, don't add lock status (or lock everything if needed)
      return manifest;
    }

    const { moduleLocks, lessonLocks, fileLocks } =
      await this.calculateLockStatus(courseId, userId, manifest);

    // Add isLocked to modules, lessons, and files
    const manifestWithLocks = {
      ...manifest,
      modules: manifest.modules.map((module: any) => ({
        ...module,
        isLocked: moduleLocks.get(module.slug) || false,
        lessons:
          module.lessons?.map((lesson: any) => ({
            ...lesson,
            isLocked: lessonLocks.get(lesson.slug) || false,
            files:
              lesson.files?.map((file: any) => {
                const fileKey =
                  file.path || `${module.slug}/${lesson.slug}/${file.title}`;
                return {
                  ...file,
                  isLocked: fileLocks.get(fileKey) || false,
                };
              }) || [],
          })) || [],
      })),
    };

    return manifestWithLocks;
  }

  async findCoursesByInstructor(
    instructorId: string,
    filterDto: LearnerCoursesFilterDto,
    userId?: string,
    user?: any,
    activeOrganizationIdHeader?: string,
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

    // Create filter with instructor ID (scope to active org via header/user)
    const filterWithInstructor = { ...filterDto, instructorId };
    return this.findAllCourses(
      filterWithInstructor,
      userId,
      user,
      activeOrganizationIdHeader,
    );
  }

  async getEnrolledCourses(
    userId: string,
    filterDto: LearnerCoursesFilterDto,
    user?: any,
    activeOrgId?: string | null,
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
      let queryBuilder = this.courseRepository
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

      // Restrict to active org only
      if (user) {
        TenantFilterUtils.applyActiveOrganizationCondition(
          queryBuilder,
          user,
          activeOrgId,
          'course.organizationId',
        );
      }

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

      // Resolve imageUrl to full SAS URL for each course
      transformedCourses = await this.resolveImageUrlsInCourses(
        transformedCourses,
      );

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
    user?: any,
    activeOrgId?: string | null,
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
      // Enhanced approach: Get courses with actual enrollment counts
      let queryBuilder = this.courseRepository
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .leftJoin(
          'course.enrollments',
          'enrollment',
          'enrollment.enrollmentStatus = :enrolledStatus',
          { enrolledStatus: EnrollmentStatus.ENROLLED },
        )
        .addSelect('COUNT(enrollment.enrollmentId)', 'enrollment_count')
        .groupBy('course.courseId')
        .addGroupBy('instructor.userId')
        .addGroupBy('instructor.firstName')
        .addGroupBy('instructor.lastName')
        .addGroupBy('instructor.email');

      // Restrict to active org only
      if (user) {
        TenantFilterUtils.applyActiveOrganizationCondition(
          queryBuilder,
          user,
          activeOrgId,
          'course.organizationId',
        );
      }

      // Apply basic filters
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

      // Sort by enrollment count (popular courses)
      queryBuilder.orderBy('enrollment_count', 'DESC');
      queryBuilder.addOrderBy('course.dateCreated', 'DESC');

      // Get total count for pagination
      let totalQuery = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
        .leftJoin(
          'course.enrollments',
          'enrollment',
          'enrollment.enrollmentStatus = :enrolledStatus',
          { enrolledStatus: EnrollmentStatus.ENROLLED },
        );

      if (user) {
        TenantFilterUtils.applyActiveOrganizationCondition(
          totalQuery,
          user,
          activeOrgId,
          'course.organizationId',
        );
      }

      // Apply same filters for count
      if (search) {
        totalQuery.andWhere(
          '(course.title ILIKE :search OR course.description ILIKE :search)',
          { search: `%${search}%` },
        );
      }
      if (level) totalQuery.andWhere('course.level = :level', { level });
      if (language)
        totalQuery.andWhere('course.language = :language', { language });
      if (deliveryMode)
        totalQuery.andWhere('course.deliveryMode = :deliveryMode', {
          deliveryMode,
        });
      if (instructorId && this.isValidUUID(instructorId)) {
        totalQuery.andWhere('instructor.userId = :instructorId', {
          instructorId,
        });
      }

      const total = await totalQuery.getCount();

      // Apply pagination
      const offset = (page - 1) * limit;
      queryBuilder.skip(offset).take(limit);

      // Execute query
      const results = await queryBuilder.getRawAndEntities();

      // Transform to response DTOs with enrollment count
      let transformedCourses = results.entities.map((course, index) => {
        const rawData = results.raw[index];
        const transformed = this.transformToResponseDto(course);
        transformed.popularity = {
          enrollmentCount: parseInt(rawData.enrollment_count) || 0,
        };
        return transformed;
      });

      // Resolve imageUrl to full SAS URL for each course
      transformedCourses = await this.resolveImageUrlsInCourses(
        transformedCourses,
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
    user?: any,
    activeOrgId?: string | null,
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
      let queryBuilder = this.courseRepository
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

      if (user) {
        TenantFilterUtils.applyActiveOrganizationCondition(
          queryBuilder,
          user,
          activeOrgId,
          'course.organizationId',
        );
      }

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

      // Resolve imageUrl to full SAS URL for each course
      transformedCourses = await this.resolveImageUrlsInCourses(
        transformedCourses,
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
    user?: any,
    activeOrganizationIdHeader?: string,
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

    const activeOrgId = user
      ? TenantFilterUtils.getActiveOrganizationId(
          user,
          activeOrganizationIdHeader,
        )
      : null;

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
    let queryBuilder = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .where('course.courseId IN (:...courseIds)', {
        courseIds: favoriteCourseIds,
      });

    if (user) {
      TenantFilterUtils.applyActiveOrganizationCondition(
        queryBuilder,
        user,
        activeOrgId,
        'course.organizationId',
      );
    }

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

    // Resolve imageUrl to full SAS URL for each course
    transformedCourses = await this.resolveImageUrlsInCourses(
      transformedCourses,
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

  private buildBaseQuery(
    user?: any,
    activeOrgId?: string | null,
  ): SelectQueryBuilder<Course> {
    const queryBuilder = this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor');

    // Apply active-org filter: only courses for user's active org (not all related orgs)
    if (user) {
      TenantFilterUtils.applyActiveOrganizationCondition(
        queryBuilder,
        user,
        activeOrgId,
        'course.organizationId',
      );
    }

    return queryBuilder.select([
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
   * Get course recommendations based on user's enrollment history and course attributes
   * Uses hybrid approach: collaborative filtering + content-based filtering
   */
  async getRecommendedCourses(
    userId: string,
    limit: number = 10,
    excludeCourseId?: string,
    user?: any,
    activeOrganizationIdHeader?: string,
  ): Promise<LearnerCourseResponseDto[]> {
    const activeOrgId = user
      ? TenantFilterUtils.getActiveOrganizationId(
          user,
          activeOrganizationIdHeader,
        )
      : null;

    try {
      // Get user's enrollment history and preferences
      const userEnrollments = await this.courseEnrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoinAndSelect('enrollment.course', 'course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .where('enrollment.userId = :userId', { userId })
        .andWhere('enrollment.enrollmentStatus IN (:...statuses)', {
          statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED],
        })
        .getMany();

      if (userEnrollments.length === 0) {
        // New user - return popular courses (scoped to active org)
        const popularCourses = await this.getPopularCourses(
          { limit, page: 1 },
          userId,
          user,
          activeOrgId,
        );
        return popularCourses.courses.slice(0, limit);
      }

      // Extract user preferences from enrollment history
      const userPreferences = this.analyzeUserPreferences(userEnrollments);

      // Get collaborative filtering recommendations
      const collaborativeRecs = await this.getCollaborativeRecommendations(
        userId,
        userEnrollments,
        limit,
      );

      // Get content-based recommendations
      const contentBasedRecs = await this.getContentBasedRecommendations(
        userPreferences,
        limit,
        excludeCourseId,
      );

      // Combine and rank recommendations
      const combinedRecommendations = this.combineRecommendations(
        collaborativeRecs,
        contentBasedRecs,
        userPreferences,
        limit,
      );

      // Add favorite status and return
      return await this.addFavoriteStatusToCourses(
        combinedRecommendations,
        userId,
      );
    } catch (error) {
      console.error('Error in getRecommendedCourses:', error);
      // Fallback to popular courses on error (scoped to active org)
      const popularCourses = await this.getPopularCourses(
        { limit, page: 1 },
        userId,
        user,
        activeOrgId,
      );
      return popularCourses.courses.slice(0, limit);
    }
  }

  /**
   * Analyze user preferences from enrollment history
   */
  private analyzeUserPreferences(enrollments: CourseEnrollment[]): {
    levels: Record<string, number>;
    languages: Record<string, number>;
    deliveryModes: Record<string, number>;
    instructors: Record<string, number>;
    avgDuration: number;
  } {
    const preferences = {
      levels: {} as Record<string, number>,
      languages: {} as Record<string, number>,
      deliveryModes: {} as Record<string, number>,
      instructors: {} as Record<string, number>,
      avgDuration: 0,
    };

    let totalDuration = 0;
    let validDurations = 0;

    enrollments.forEach((enrollment) => {
      const course = enrollment.course;

      // Count preferences with higher weight for completed courses
      const weight =
        enrollment.enrollmentStatus === EnrollmentStatus.COMPLETED ? 2 : 1;

      if (course.level) {
        preferences.levels[course.level] =
          (preferences.levels[course.level] || 0) + weight;
      }

      if (course.language) {
        preferences.languages[course.language] =
          (preferences.languages[course.language] || 0) + weight;
      }

      if (course.deliveryMode) {
        preferences.deliveryModes[course.deliveryMode] =
          (preferences.deliveryModes[course.deliveryMode] || 0) + weight;
      }

      if (course.instructor?.userId) {
        preferences.instructors[course.instructor.userId] =
          (preferences.instructors[course.instructor.userId] || 0) + weight;
      }

      if (course.duration && course.duration > 0) {
        totalDuration += course.duration;
        validDurations++;
      }
    });

    preferences.avgDuration =
      validDurations > 0 ? totalDuration / validDurations : 0;

    return preferences;
  }

  /**
   * Get recommendations based on what similar users enrolled in
   */
  private async getCollaborativeRecommendations(
    userId: string,
    userEnrollments: CourseEnrollment[],
    limit: number,
  ): Promise<LearnerCourseResponseDto[]> {
    try {
      const userCourseIds = userEnrollments.map((e) => e.courseId);

      if (userCourseIds.length === 0) return [];

      // Find users who enrolled in similar courses
      const similarUsersQuery = this.courseEnrollmentRepository
        .createQueryBuilder('enrollment')
        .select('enrollment.userId')
        .addSelect('COUNT(*)', 'commonCourses')
        .where('enrollment.courseId IN (:...courseIds)', {
          courseIds: userCourseIds,
        })
        .andWhere('enrollment.userId != :userId', { userId })
        .andWhere('enrollment.enrollmentStatus IN (:...statuses)', {
          statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED],
        })
        .groupBy('enrollment.userId')
        .having('COUNT(*) >= :minCommon', {
          minCommon: Math.max(1, Math.floor(userCourseIds.length * 0.3)),
        })
        .orderBy('commonCourses', 'DESC')
        .limit(50); // Limit similar users for performance

      const similarUsers = await similarUsersQuery.getRawMany();

      if (similarUsers.length === 0) return [];

      const similarUserIds = similarUsers.map((u) => u.enrollment_userId);

      // Get courses that similar users enrolled in but current user hasn't
      const recommendedCoursesQuery = this.courseRepository
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .leftJoin(
          'course.enrollments',
          'enrollment',
          'enrollment.enrollmentStatus IN (:...statuses)',
          { statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED] },
        )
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
        .addSelect('COUNT(enrollment.enrollmentId)', 'recommendationScore')
        .where('enrollment.userId IN (:...similarUserIds)', { similarUserIds })
        .andWhere('course.courseId NOT IN (:...userCourseIds)', {
          userCourseIds,
        })
        .groupBy('course.courseId')
        .addGroupBy('instructor.userId')
        .orderBy('recommendationScore', 'DESC')
        .limit(limit);

      const results = await recommendedCoursesQuery.getRawAndEntities();

      let courses = results.entities.map((course) =>
        this.transformToResponseDto(course),
      );
      courses = await this.resolveImageUrlsInCourses(courses);
      return courses;
    } catch (error) {
      console.error('Error in getCollaborativeRecommendations:', error);
      return [];
    }
  }

  /**
   * Get recommendations based on course content similarity
   */
  private async getContentBasedRecommendations(
    userPreferences: any,
    limit: number,
    excludeCourseId?: string,
  ): Promise<LearnerCourseResponseDto[]> {
    try {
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

      // Apply content-based filters based on user preferences
      const conditions: string[] = [];

      // Prefer user's favorite levels
      const topLevels = Object.entries(userPreferences.levels)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 3)
        .map(([level]) => level);

      if (topLevels.length > 0) {
        conditions.push(`course.level IN (:...topLevels)`);
        queryBuilder.setParameter('topLevels', topLevels);
      }

      // Prefer user's favorite languages
      const topLanguages = Object.entries(userPreferences.languages)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 2)
        .map(([lang]) => lang);

      if (topLanguages.length > 0) {
        conditions.push(`course.language IN (:...topLanguages)`);
        queryBuilder.setParameter('topLanguages', topLanguages);
      }

      // Prefer user's favorite delivery modes
      const topDeliveryModes = Object.entries(userPreferences.deliveryModes)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 2)
        .map(([mode]) => mode);

      if (topDeliveryModes.length > 0) {
        conditions.push(`course.deliveryMode IN (:...topDeliveryModes)`);
        queryBuilder.setParameter('topDeliveryModes', topDeliveryModes);
      }

      // Prefer courses from instructors user has taken before
      const topInstructors = Object.entries(userPreferences.instructors)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 5)
        .map(([instructorId]) => instructorId);

      if (topInstructors.length > 0) {
        conditions.push(`instructor.userId IN (:...topInstructors)`);
        queryBuilder.setParameter('topInstructors', topInstructors);
      }

      // Prefer similar duration courses (within 50% range)
      if (userPreferences.avgDuration > 0) {
        const minDuration = Math.floor(userPreferences.avgDuration * 0.5);
        const maxDuration = Math.floor(userPreferences.avgDuration * 1.5);
        conditions.push(
          `course.duration BETWEEN :minDuration AND :maxDuration`,
        );
        queryBuilder.setParameter('minDuration', minDuration);
        queryBuilder.setParameter('maxDuration', maxDuration);
      }

      // Combine conditions with OR to be more flexible
      if (conditions.length > 0) {
        queryBuilder.where(`(${conditions.join(' OR ')})`);
      }

      // Exclude specific course if provided
      if (excludeCourseId) {
        queryBuilder.andWhere('course.courseId != :excludeCourseId', {
          excludeCourseId,
        });
      }

      // Order by most recent first
      queryBuilder.orderBy('course.dateCreated', 'DESC');
      queryBuilder.limit(limit);

      const courses = await queryBuilder.getMany();
      let transformed = courses.map((course) =>
        this.transformToResponseDto(course),
      );
      transformed = await this.resolveImageUrlsInCourses(transformed);
      return transformed;
    } catch (error) {
      console.error('Error in getContentBasedRecommendations:', error);
      return [];
    }
  }

  /**
   * Combine collaborative and content-based recommendations with scoring
   */
  private combineRecommendations(
    collaborative: LearnerCourseResponseDto[],
    contentBased: LearnerCourseResponseDto[],
    userPreferences: any,
    limit: number,
  ): LearnerCourseResponseDto[] {
    const scoreMap = new Map<
      string,
      { course: LearnerCourseResponseDto; score: number }
    >();

    // Add collaborative recommendations with higher weight
    collaborative.forEach((course, index) => {
      const score = (collaborative.length - index) * 2; // Higher score for better collaborative matches
      scoreMap.set(course.courseId, { course, score });
    });

    // Add content-based recommendations
    contentBased.forEach((course, index) => {
      const baseScore = contentBased.length - index;
      const existingEntry = scoreMap.get(course.courseId);

      if (existingEntry) {
        // Course appears in both lists - boost score
        existingEntry.score += baseScore + 1;
      } else {
        scoreMap.set(course.courseId, { course, score: baseScore });
      }
    });

    // Sort by score and return top recommendations
    return Array.from(scoreMap.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.course);
  }

  /**
   * Check if a file is locked for a user
   */
  private async isFileLocked(
    courseId: string,
    filePath: string,
    userId: string,
  ): Promise<boolean> {
    // Get course manifest
    const course = await this.courseRepository.findOne({
      where: { courseId },
      select: ['courseId', 'manifest'],
    });

    if (!course?.manifest) {
      return false; // No manifest, assume unlocked
    }

    // Calculate lock status
    const { fileLocks } = await this.calculateLockStatus(
      courseId,
      userId,
      course.manifest,
    );

    // Check if this specific file is locked
    return fileLocks.get(filePath) || false;
  }

  /**
   * Get a file from a course's DigitalOcean bucket (learner access)
   * This method bypasses the restrictive access control of the main courses service
   */
  async getCourseFile(
    courseId: string,
    filePath: string,
    userId?: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    // Find the course without access restrictions
    const course = await this.courseRepository.findOne({
      where: { courseId },
      select: ['courseId', 'bucketUrl'],
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if file is locked if userId is provided
    if (userId) {
      const isLocked = await this.isFileLocked(courseId, filePath, userId);
      if (isLocked) {
        throw new ForbiddenException(
          'This content is locked. Complete all previous lessons to unlock it.',
        );
      }
    }

    // Check pre-assessment completion if userId is provided (fallback check)
    if (userId) {
      const hasCompletedPreAssessment =
        await this.examsService.hasCompletedPreAssessment(userId, courseId);

      if (!hasCompletedPreAssessment) {
        throw new ForbiddenException(
          'Please complete the pre-assessment before accessing course content. The pre-assessment must be completed first.',
        );
      }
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
      const fileContent = await this.spacesService.getFile(
        bucketName,
        filePath,
      );

      // Automatically track current position when a file is accessed (non-blocking)
      if (userId) {
        this.trackFileAccess(courseId, filePath, userId).catch((error) => {
          // Silently fail - don't block file access if tracking fails
          console.error('Failed to track file access:', error);
        });
      }

      return fileContent;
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

  /**
   * Track file access to update current position
   */
  private async trackFileAccess(
    courseId: string,
    filePath: string,
    userId: string,
  ): Promise<void> {
    try {
      // Parse file path: "module-slug/lesson-slug/filename"
      const pathParts = filePath.split('/');
      if (pathParts.length < 3) {
        return; // Invalid path format, skip tracking
      }

      const moduleSlug = pathParts[0];
      const lessonSlug = pathParts[1];
      const fileName = pathParts[2];

      // Get course to verify manifest
      const course = await this.courseRepository.findOne({
        where: { courseId },
        select: ['courseId', 'manifest'],
      });

      if (!course?.manifest) {
        return; // No manifest, skip tracking
      }

      // Verify module and lesson exist in manifest
      const manifest = course.manifest;
      const module = manifest.modules?.find((m: any) => m.slug === moduleSlug);
      if (!module) {
        return; // Module not found, skip tracking
      }

      const lesson = module.lessons?.find((l: any) => l.slug === lessonSlug);
      if (!lesson) {
        return; // Lesson not found, skip tracking
      }

      // Find file in lesson to get file type
      const file = lesson.files?.find((f: any) => {
        // Match by path or by filename
        return f.path === filePath || f.path?.endsWith(fileName);
      });

      const fileType = file?.type || 'lecture';

      // Update unified progress to track current position
      await this.unifiedProgressService.updateLessonProgress(userId, {
        courseId,
        lessonSlug,
        moduleSlug,
        contentProgress: {
          [filePath]: {
            type: fileType,
            completed: false,
            progressPercentage: 0,
            timeSpent: 0,
            lastAccessed: new Date().toISOString(),
            metadata: {},
          },
        },
      });
    } catch (error) {
      // Silently fail - don't throw errors for tracking
      console.error('Error tracking file access:', error);
    }
  }
}
