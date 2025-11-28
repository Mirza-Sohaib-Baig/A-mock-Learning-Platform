import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ScormSession,
  ScormCompletionStatus,
  ScormSuccessStatus,
  ScormSessionStatus,
} from '../entities/scorm-session.entity';
import {
  LessonProgress,
  LessonCompletionStatus,
} from '../entities/lesson-progress.entity';
import {
  CourseProgressSummary,
  ProgressCalculationMethod,
} from '../entities/course-progress-summary.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { InitializeScormSessionDto } from '../dto/initialize-scorm-session.dto';
import { UpdateScormProgressDto } from '../dto/update-scorm-progress.dto';
import { UpdateLessonProgressDto } from '../dto/update-lesson-progress.dto';
import { ExamsService } from '../../exams/services/exams.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ScormProgressService {
  private readonly logger = new Logger(ScormProgressService.name);

  constructor(
    @InjectRepository(ScormSession)
    private readonly scormSessionRepository: Repository<ScormSession>,
    @InjectRepository(LessonProgress)
    private readonly lessonProgressRepository: Repository<LessonProgress>,
    @InjectRepository(CourseProgressSummary)
    private readonly courseProgressRepository: Repository<CourseProgressSummary>,
    @InjectRepository(CourseEnrollment)
    private readonly enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly examsService: ExamsService,
  ) {}

  /**
   * Initialize a new SCORM session
   */
  async initializeScormSession(
    userId: string,
    dto: InitializeScormSessionDto,
  ): Promise<ScormSession> {
    // Validate user enrollment (commented out for development)
    // await this.validateUserEnrollment(userId, dto.courseId);

    // Check for existing active session
    const existingSession = await this.scormSessionRepository.findOne({
      where: {
        userId,
        courseId: dto.courseId,
        scoId: dto.scoId,
        sessionStatus: ScormSessionStatus.ACTIVE,
      },
    });

    if (existingSession) {
      // Update last accessed and return existing session
      existingSession.lastAccessed = new Date();
      if (dto.metadata) {
        existingSession.metadata = {
          ...existingSession.metadata,
          ...dto.metadata,
        };
      }
      return await this.scormSessionRepository.save(existingSession);
    }

    // Create new session
    const sessionId = uuidv4();
    const session = this.scormSessionRepository.create({
      sessionId,
      courseId: dto.courseId,
      userId,
      scoId: dto.scoId,
      lessonSlug: dto.lessonSlug,
      moduleSlug: dto.moduleSlug,
      sessionStatus: ScormSessionStatus.ACTIVE,
      completionStatus:
        dto.completionStatus || ScormCompletionStatus.NOT_ATTEMPTED,
      successStatus: dto.successStatus || ScormSuccessStatus.UNKNOWN,
      progressMeasure: dto.progressMeasure || 0,
      lessonLocation: dto.lessonLocation,
      suspendData: dto.suspendData,
      lessonMode: dto.lessonMode || 'normal',
      credit: dto.credit || 'credit',
      entry: 'ab-initio', // First time entry
      lastAccessed: new Date(),
      metadata: dto.metadata,
    });

    const savedSession = await this.scormSessionRepository.save(session);

    // Initialize lesson progress if lesson slug is provided
    if (dto.lessonSlug) {
      await this.initializeLessonProgress(
        userId,
        dto.courseId,
        dto.lessonSlug,
        dto.moduleSlug,
      );
    }

    this.logger.log(
      `SCORM session initialized for user ${userId}, course ${dto.courseId}, SCO ${dto.scoId}`,
    );
    return savedSession;
  }

  /**
   * Update SCORM progress data
   */
  async updateScormProgress(
    userId: string,
    dto: UpdateScormProgressDto,
  ): Promise<ScormSession> {
    const session = await this.scormSessionRepository.findOne({
      where: { id: dto.sessionId, userId },
      relations: ['course'],
    });

    if (!session) {
      throw new NotFoundException('SCORM session not found');
    }

    if (session.sessionStatus === ScormSessionStatus.TERMINATED) {
      throw new BadRequestException('Cannot update terminated session');
    }

    // Update session data
    if (dto.completionStatus !== undefined) {
      session.completionStatus = dto.completionStatus;
    }
    if (dto.successStatus !== undefined) {
      session.successStatus = dto.successStatus;
    }
    if (dto.progressMeasure !== undefined) {
      session.progressMeasure = dto.progressMeasure;
    }
    if (dto.scoreScaled !== undefined) {
      session.scoreScaled = dto.scoreScaled;
    }
    if (dto.scoreRaw !== undefined) {
      session.scoreRaw = dto.scoreRaw;
    }
    if (dto.scoreMin !== undefined) {
      session.scoreMin = dto.scoreMin;
    }
    if (dto.scoreMax !== undefined) {
      session.scoreMax = dto.scoreMax;
    }
    if (dto.sessionTime !== undefined) {
      session.sessionTime = dto.sessionTime;
      // Update total time
      session.totalTime = (session.totalTime || 0) + dto.sessionTime;
    }
    if (dto.lessonLocation !== undefined) {
      session.lessonLocation = dto.lessonLocation;
    }
    if (dto.suspendData !== undefined) {
      session.suspendData = dto.suspendData;
    }
    if (dto.entry !== undefined) {
      session.entry = dto.entry;
    }
    if (dto.exit !== undefined) {
      session.exit = dto.exit;
    }
    if (dto.interactions !== undefined) {
      session.interactions = dto.interactions;
    }
    if (dto.objectives !== undefined) {
      session.objectives = dto.objectives;
    }
    if (dto.commentsFromLearner !== undefined) {
      session.commentsFromLearner = dto.commentsFromLearner;
    }
    if (dto.metadata !== undefined) {
      session.metadata = { ...session.metadata, ...dto.metadata };
    }

    session.lastAccessed = new Date();

    const updatedSession = await this.scormSessionRepository.save(session);

    // Update lesson progress if lesson slug is available
    if (session.lessonSlug) {
      await this.updateLessonProgressFromScorm(session);
    }

    // Force commit if requested or if completion status changed
    if (
      dto.forceCommit ||
      dto.completionStatus === ScormCompletionStatus.COMPLETED
    ) {
      await this.recalculateCourseProgress(userId, session.courseId);
    }

    this.logger.log(`SCORM progress updated for session ${dto.sessionId}`);
    return updatedSession;
  }

  /**
   * Update lesson progress
   */
  async updateLessonProgress(
    userId: string,
    dto: UpdateLessonProgressDto,
  ): Promise<LessonProgress> {
    // Validate user enrollment (commented out for development)
    // await this.validateUserEnrollment(userId, dto.courseId);

    let lessonProgress = await this.lessonProgressRepository.findOne({
      where: {
        userId,
        courseId: dto.courseId,
        lessonSlug: dto.lessonSlug,
      },
    });

    if (!lessonProgress) {
      // Create new lesson progress
      lessonProgress = await this.initializeLessonProgress(
        userId,
        dto.courseId,
        dto.lessonSlug,
        dto.moduleSlug,
        dto.lessonTitle,
      );
    }

    // Update progress data
    if (dto.completionStatus !== undefined) {
      lessonProgress.completionStatus = dto.completionStatus;
    }
    if (dto.progressPercentage !== undefined) {
      lessonProgress.progressPercentage = dto.progressPercentage;
    }
    if (dto.timeSpent !== undefined) {
      lessonProgress.timeSpent += dto.timeSpent;
    }
    if (dto.score !== undefined) {
      lessonProgress.score = dto.score;
    }
    if (dto.passingScore !== undefined) {
      lessonProgress.passingScore = dto.passingScore;
    }
    if (dto.passed !== undefined) {
      lessonProgress.passed = dto.passed;
    }
    if (dto.bookmark !== undefined) {
      lessonProgress.bookmark = dto.bookmark;
    }
    if (dto.contentProgress !== undefined) {
      lessonProgress.contentProgress = {
        ...lessonProgress.contentProgress,
        ...dto.contentProgress,
      };
    }
    if (dto.scormData !== undefined) {
      lessonProgress.scormData = {
        ...lessonProgress.scormData,
        ...dto.scormData,
      };
    }
    if (dto.metadata !== undefined) {
      lessonProgress.metadata = {
        ...lessonProgress.metadata,
        ...dto.metadata,
      };
    }

    // Update timestamps
    if (!lessonProgress.firstAccessed) {
      lessonProgress.firstAccessed = new Date();
    }
    lessonProgress.lastAccessed = new Date();

    // Mark as completed if progress is 100%
    if (
      dto.progressPercentage === 100 &&
      lessonProgress.completionStatus !== LessonCompletionStatus.COMPLETED
    ) {
      lessonProgress.completionStatus = LessonCompletionStatus.COMPLETED;
      lessonProgress.completedAt = new Date();
    }

    const updatedProgress =
      await this.lessonProgressRepository.save(lessonProgress);

    // Recalculate course progress if requested
    if (dto.recalculateCourseProgress !== false) {
      await this.recalculateCourseProgress(userId, dto.courseId);
    }

    this.logger.log(
      `Lesson progress updated for user ${userId}, lesson ${dto.lessonSlug}`,
    );
    return updatedProgress;
  }

  /**
   * Terminate SCORM session
   */
  async terminateScormSession(
    userId: string,
    sessionId: string,
    suspendData?: string,
  ): Promise<ScormSession> {
    const session = await this.scormSessionRepository.findOne({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new NotFoundException('SCORM session not found');
    }

    session.sessionStatus = ScormSessionStatus.TERMINATED;
    session.exit = 'normal';
    session.lastAccessed = new Date();

    if (suspendData) {
      session.suspendData = suspendData;
    }

    const terminatedSession = await this.scormSessionRepository.save(session);

    // Update lesson progress and recalculate course progress
    if (session.lessonSlug) {
      await this.updateLessonProgressFromScorm(session);
      await this.recalculateCourseProgress(userId, session.courseId);
    }

    this.logger.log(`SCORM session terminated for session ${sessionId}`);
    return terminatedSession;
  }

  /**
   * Get user's course progress summary
   */
  async getCourseProgressSummary(
    userId: string,
    courseId: string,
  ): Promise<CourseProgressSummary> {
    let summary = await this.courseProgressRepository.findOne({
      where: { userId, courseId },
      relations: ['course', 'user'],
    });

    if (!summary) {
      summary = await this.initializeCourseProgress(userId, courseId);
    }

    return summary;
  }

  /**
   * Get user's lesson progress for a course
   */
  async getUserLessonProgress(
    userId: string,
    courseId: string,
  ): Promise<LessonProgress[]> {
    return await this.lessonProgressRepository.find({
      where: { userId, courseId },
      order: { lastAccessed: 'DESC' },
    });
  }

  /**
   * Get active SCORM sessions for a user
   */
  async getActiveScormSessions(
    userId: string,
    courseId?: string,
  ): Promise<ScormSession[]> {
    const where: any = {
      userId,
      sessionStatus: ScormSessionStatus.ACTIVE,
    };

    if (courseId) {
      where.courseId = courseId;
    }

    return await this.scormSessionRepository.find({
      where,
      relations: ['course'],
      order: { lastAccessed: 'DESC' },
    });
  }

  /**
   * Private helper methods
   */

  private async validateUserEnrollment(
    userId: string,
    courseId: string,
  ): Promise<void> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        userId,
        courseId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('User not enrolled in this course');
    }
  }

  async initializeLessonProgress(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug?: string,
    lessonTitle?: string,
  ): Promise<LessonProgress> {
    this.logger.log(
      `Initializing lesson progress for user ${userId}, course ${courseId}, lesson ${lessonSlug}`,
    );

    // Check if lesson progress already exists
    const existingProgress = await this.lessonProgressRepository.findOne({
      where: {
        userId,
        courseId,
        lessonSlug,
      },
    });

    if (existingProgress) {
      this.logger.log(
        `Lesson progress already exists for user ${userId}, lesson ${lessonSlug}, returning existing record`,
      );
      return existingProgress;
    }

    this.logger.log(
      `No existing lesson progress found, creating new record for user ${userId}, lesson ${lessonSlug}`,
    );

    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Extract lesson title from manifest if not provided
    if (!lessonTitle && course.manifest) {
      lessonTitle = this.extractLessonTitleFromManifest(
        course.manifest,
        lessonSlug,
      );
    }

    const lessonProgress = this.lessonProgressRepository.create({
      userId,
      courseId,
      lessonSlug,
      moduleSlug:
        moduleSlug ||
        this.extractModuleSlugFromManifest(course.manifest, lessonSlug),
      lessonTitle: lessonTitle || lessonSlug,
      completionStatus: LessonCompletionStatus.NOT_STARTED,
      progressPercentage: 0,
      timeSpent: 0,
      contentProgress: {},
      scormData: {},
    });

    try {
      const savedProgress =
        await this.lessonProgressRepository.save(lessonProgress);
      this.logger.log(
        `Lesson progress initialized for user ${userId}, lesson ${lessonSlug}`,
      );
      return savedProgress;
    } catch (error) {
      // Handle duplicate key constraint violation
      if (
        error.code === '23505' &&
        error.constraint === 'UQ_lesson_progress_user_course_lesson'
      ) {
        this.logger.warn(
          `Duplicate lesson progress detected for user ${userId}, lesson ${lessonSlug}, fetching existing record`,
        );
        // Fetch and return the existing record
        const existingProgress = await this.lessonProgressRepository.findOne({
          where: {
            userId,
            courseId,
            lessonSlug,
          },
        });
        if (existingProgress) {
          return existingProgress;
        }
      }
      // Re-throw if it's not a duplicate key error or if we can't find the existing record
      throw error;
    }
  }

  private async initializeCourseProgress(
    userId: string,
    courseId: string,
  ): Promise<CourseProgressSummary> {
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Calculate total lessons from manifest
    const totalLessons = this.calculateTotalLessonsFromManifest(
      course.manifest,
    );

    const summary = this.courseProgressRepository.create({
      userId,
      courseId,
      overallCompletionStatus: ScormCompletionStatus.NOT_ATTEMPTED,
      overallSuccessStatus: ScormSuccessStatus.UNKNOWN,
      overallProgressPercentage: 0,
      totalLessons,
      completedLessons: 0,
      inProgressLessons: 0,
      notStartedLessons: totalLessons,
      totalTimeSpent: 0,
      calculationMethod: ProgressCalculationMethod.EQUAL_WEIGHTING,
      lessonCompletionSummary: {},
      contentTypeProgress: {},
      scormTrackingData: {
        sessionCount: 0,
        activeSessions: 0,
      },
    });

    const savedSummary = await this.courseProgressRepository.save(summary);
    this.logger.log(
      `Course progress initialized for user ${userId}, course ${courseId}`,
    );

    return savedSummary;
  }

  private async updateLessonProgressFromScorm(
    session: ScormSession,
  ): Promise<void> {
    if (!session.lessonSlug) return;

    const lessonProgress = await this.lessonProgressRepository.findOne({
      where: {
        userId: session.userId,
        courseId: session.courseId,
        lessonSlug: session.lessonSlug,
      },
    });

    if (!lessonProgress) return;

    // Update lesson progress based on SCORM data
    lessonProgress.scormData = {
      ...lessonProgress.scormData,
      completionStatus: session.completionStatus,
      successStatus: session.successStatus,
      progressMeasure: session.progressMeasure,
      suspendData: session.suspendData,
      lessonLocation: session.lessonLocation,
      sessionTime: session.sessionTime,
      totalTime: session.totalTime,
    };

    // Update progress percentage based on SCORM progress measure
    if (session.progressMeasure !== undefined) {
      lessonProgress.progressPercentage = session.progressMeasure * 100;
    }

    // Update completion status
    if (session.completionStatus === ScormCompletionStatus.COMPLETED) {
      lessonProgress.completionStatus = LessonCompletionStatus.COMPLETED;
      if (!lessonProgress.completedAt) {
        lessonProgress.completedAt = new Date();
      }
    } else if (session.completionStatus === ScormCompletionStatus.INCOMPLETE) {
      lessonProgress.completionStatus = LessonCompletionStatus.IN_PROGRESS;
    }

    // Update time spent
    if (session.totalTime) {
      lessonProgress.timeSpent = session.totalTime;
    }

    // Update bookmark
    if (session.lessonLocation) {
      lessonProgress.bookmark = session.lessonLocation;
    }

    lessonProgress.lastAccessed = new Date();

    await this.lessonProgressRepository.save(lessonProgress);
  }

  private async recalculateCourseProgress(
    userId: string,
    courseId: string,
  ): Promise<CourseProgressSummary> {
    let summary = await this.courseProgressRepository.findOne({
      where: { userId, courseId },
    });

    if (!summary) {
      summary = await this.initializeCourseProgress(userId, courseId);
    }

    // Get all lesson progress for the course
    const lessonProgresses = await this.lessonProgressRepository.find({
      where: { userId, courseId },
    });

    // Calculate progress statistics
    const totalLessons = lessonProgresses.length || summary.totalLessons;
    const completedLessons = lessonProgresses.filter(
      (p) => p.completionStatus === LessonCompletionStatus.COMPLETED,
    ).length;
    const inProgressLessons = lessonProgresses.filter(
      (p) => p.completionStatus === LessonCompletionStatus.IN_PROGRESS,
    ).length;
    const notStartedLessons =
      totalLessons - completedLessons - inProgressLessons;

    // Calculate overall progress percentage
    const overallProgressPercentage =
      totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0;

    // Calculate total time spent
    const totalTimeSpent = lessonProgresses.reduce(
      (total, lesson) => total + (lesson.timeSpent || 0),
      0,
    );

    // Update lesson completion summary
    const lessonCompletionSummary: any = {};
    lessonProgresses.forEach((lesson) => {
      lessonCompletionSummary[lesson.lessonSlug] = {
        completionStatus: lesson.completionStatus,
        progressPercentage: lesson.progressPercentage,
        timeSpent: lesson.timeSpent,
        lastAccessed: lesson.lastAccessed,
        completed: lesson.completionStatus === LessonCompletionStatus.COMPLETED,
      };
    });

    // Determine overall completion and success status
    let overallCompletionStatus = ScormCompletionStatus.NOT_ATTEMPTED;
    let overallSuccessStatus = ScormSuccessStatus.UNKNOWN;

    if (completedLessons === totalLessons && totalLessons > 0) {
      overallCompletionStatus = ScormCompletionStatus.COMPLETED;
      overallSuccessStatus = ScormSuccessStatus.PASSED;
      if (!summary.completedAt) {
        summary.completedAt = new Date();
      }
    } else if (inProgressLessons > 0 || completedLessons > 0) {
      overallCompletionStatus = ScormCompletionStatus.INCOMPLETE;
    }

    // Update summary
    summary.overallCompletionStatus = overallCompletionStatus;
    summary.overallSuccessStatus = overallSuccessStatus;
    summary.overallProgressPercentage = overallProgressPercentage;
    summary.scormProgressMeasure = overallProgressPercentage / 100;
    summary.totalLessons = totalLessons;
    summary.completedLessons = completedLessons;
    summary.inProgressLessons = inProgressLessons;
    summary.notStartedLessons = notStartedLessons;
    summary.totalTimeSpent = totalTimeSpent;
    summary.lessonCompletionSummary = lessonCompletionSummary;
    summary.lastAccessed = new Date();

    if (
      !summary.firstAccessed &&
      (completedLessons > 0 || inProgressLessons > 0)
    ) {
      summary.firstAccessed = new Date();
    }

    const updatedSummary = await this.courseProgressRepository.save(summary);

    // Update course enrollment progress percentage
    await this.updateCourseEnrollmentProgress(
      userId,
      courseId,
      overallProgressPercentage,
    );

    this.logger.log(
      `Course progress recalculated for user ${userId}, course ${courseId}: ${overallProgressPercentage}%`,
    );
    return updatedSummary;
  }

  private async updateCourseEnrollmentProgress(
    userId: string,
    courseId: string,
    progressPercentage: number,
  ): Promise<void> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { userId, courseId },
    });

    if (enrollment) {
      enrollment.progressPercentage = progressPercentage;

      // Update enrollment status based on progress AND post-assessment
      if (progressPercentage === 100) {
        // Check if post-assessment is required and completed
        const postAssessment =
          await this.examsService.getPostAssessmentForCourse(courseId);
        const hasPostAssessment = !!postAssessment;

        if (hasPostAssessment) {
          const postAssessmentCompleted =
            await this.examsService.hasCompletedPostAssessment(
              userId,
              courseId,
            );
          // Only mark as completed if post-assessment is also done
          if (postAssessmentCompleted) {
            enrollment.enrollmentStatus = EnrollmentStatus.COMPLETED;
            if (!enrollment.completionDate) {
              enrollment.completionDate = new Date();
            }
          }
          // If post-assessment not completed, keep status as ENROLLED even at 100% progress
        } else {
          // No post-assessment required, mark as completed
          enrollment.enrollmentStatus = EnrollmentStatus.COMPLETED;
          if (!enrollment.completionDate) {
            enrollment.completionDate = new Date();
          }
        }
      }

      await this.enrollmentRepository.save(enrollment);
    }
  }

  private extractLessonTitleFromManifest(
    manifest: any,
    lessonSlug: string,
  ): string {
    if (!manifest?.modules) return lessonSlug;

    for (const module of manifest.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.slug === lessonSlug) {
            return lesson.title || lessonSlug;
          }
        }
      }
    }

    return lessonSlug;
  }

  private extractModuleSlugFromManifest(
    manifest: any,
    lessonSlug: string,
  ): string {
    if (!manifest?.modules) return '';

    for (const module of manifest.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.slug === lessonSlug) {
            return module.slug || '';
          }
        }
      }
    }

    return '';
  }

  private calculateTotalLessonsFromManifest(manifest: any): number {
    if (!manifest?.modules) return 0;

    let totalLessons = 0;
    for (const module of manifest.modules) {
      if (module.lessons) {
        totalLessons += module.lessons.length;
      }
    }

    return totalLessons;
  }
}
