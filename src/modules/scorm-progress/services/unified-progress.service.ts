import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { ExamsService } from '../../exams/services/exams.service';
import {
  UnifiedCompletionStatus,
  UnifiedCourseProgress,
  UnifiedSuccessStatus,
} from '../entities/unified-course-progress.entity';

export interface VideoProgressEvent {
  playbackId: string;
  currentTime: number;
  duration: number;
  progressPercentage: number;
  eventType: 'play' | 'pause' | 'seek' | 'complete' | 'progress';
  timestamp: Date;
}

export interface LessonProgressUpdate {
  courseId: string;
  lessonSlug: string;
  moduleSlug: string;
  completionStatus?: UnifiedCompletionStatus;
  progressPercentage?: number;
  timeSpent?: number;
  score?: number;
  passed?: boolean;
  bookmark?: string;
  completedAt?: Date;
  contentProgress?: any;
  scormData?: any;
  metadata?: any;
}

@Injectable()
export class UnifiedProgressService {
  private readonly logger = new Logger(UnifiedProgressService.name);

  constructor(
    @InjectRepository(UnifiedCourseProgress)
    private readonly unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(CourseEnrollment)
    private readonly enrollmentRepository: Repository<CourseEnrollment>,
    private readonly examsService: ExamsService,
  ) {}

  /**
   * Get or create unified course progress
   */
  async getOrCreateCourseProgress(
    userId: string,
    courseId: string,
  ): Promise<UnifiedCourseProgress> {
    let progress = await this.unifiedProgressRepository.findOne({
      where: { userId, courseId },
      relations: ['course', 'user'],
    });

    if (!progress) {
      progress = await this.createCourseProgress(userId, courseId);
    }

    return progress;
  }

  /**
   * Create new course progress record
   */
  private async createCourseProgress(
    userId: string,
    courseId: string,
  ): Promise<UnifiedCourseProgress> {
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

    const progress = this.unifiedProgressRepository.create({
      userId,
      courseId,
      overallProgressPercentage: 0,
      overallCompletionStatus: UnifiedCompletionStatus.NOT_STARTED,
      overallSuccessStatus: UnifiedSuccessStatus.UNKNOWN,
      totalLessons,
      completedLessons: 0,
      inProgressLessons: 0,
      notStartedLessons: totalLessons,
      totalTimeSpent: 0,
      calculationMethod: 'equal_weighting' as any,
      lessonProgress: {},
      contentProgress: {},
      scormSessions: {},
      metadata: {},
    });

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Created unified course progress for user ${userId}, course ${courseId}`,
    );

    return savedProgress;
  }

  /**
   * Update lesson progress
   */
  async updateLessonProgress(
    userId: string,
    updateData: LessonProgressUpdate,
  ): Promise<UnifiedCourseProgress> {
    const progress = await this.getOrCreateCourseProgress(
      userId,
      updateData.courseId,
    );

    // Validate that the lesson belongs to the specified module
    const course = await this.courseRepository.findOne({
      where: { courseId: updateData.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const manifest = course.manifest;
    if (!manifest || !manifest.modules) {
      throw new NotFoundException('Course manifest is missing or invalid');
    }

    // Find the module and verify the lesson exists in it
    let targetModule = manifest.modules.find(
      (m: any) => m.slug === updateData.moduleSlug,
    );

    let actualModuleSlug = updateData.moduleSlug;

    // If module not found, try to auto-detect it by searching for the lesson
    if (!targetModule) {
      this.logger.warn(
        `Module '${updateData.moduleSlug}' not found, attempting to auto-detect from lesson '${updateData.lessonSlug}'`,
      );

      // Search for the lesson across all modules
      for (const module of manifest.modules) {
        const lesson = module.lessons?.find(
          (l: any) => l.slug === updateData.lessonSlug,
        );
        if (lesson) {
          targetModule = module;
          actualModuleSlug = module.slug;
          this.logger.log(
            `Auto-detected module '${actualModuleSlug}' for lesson '${updateData.lessonSlug}'`,
          );
          break;
        }
      }
    }

    if (!targetModule) {
      throw new NotFoundException(
        `Module '${updateData.moduleSlug}' not found in course, and lesson '${updateData.lessonSlug}' not found in any module`,
      );
    }

    const targetLesson = targetModule.lessons?.find(
      (l: any) => l.slug === updateData.lessonSlug,
    );

    if (!targetLesson) {
      throw new NotFoundException(
        `Lesson '${updateData.lessonSlug}' not found in module '${actualModuleSlug}'`,
      );
    }

    // Use the actual module slug (may be different from what was sent)
    const finalModuleSlug = actualModuleSlug;

    // Ensure totalLessons is properly set from course manifest
    if (progress.totalLessons === 0 || !progress.totalLessons) {
      const totalLessons = this.calculateTotalLessonsFromManifest(manifest);
      progress.totalLessons = totalLessons;
      progress.notStartedLessons =
        totalLessons - progress.completedLessons - progress.inProgressLessons;
    }

    // Get current lesson progress
    const currentLessonProgress = progress.getLessonProgress(
      updateData.lessonSlug,
      finalModuleSlug,
    );

    // Merge or replace content progress if provided
    let mergedContentProgress = currentLessonProgress?.contentProgress || {};
    if (updateData.contentProgress) {
      // Check if we want to replace completely (when contentProgress is explicitly set to empty object)
      if (
        Object.keys(updateData.contentProgress).length === 0 &&
        updateData.contentProgress.constructor === Object
      ) {
        // Replace completely with empty object
        mergedContentProgress = {};
      } else {
        // Merge with existing contentProgress
        mergedContentProgress = {
          ...mergedContentProgress,
          ...updateData.contentProgress,
        };
      }
    }

    // Calculate lesson progress from file progress if contentProgress is provided
    let calculatedProgressPercentage = updateData.progressPercentage || 0;
    let calculatedCompletionStatus =
      updateData.completionStatus || UnifiedCompletionStatus.NOT_STARTED;
    let calculatedTimeSpent = updateData.timeSpent || 0;

    // Always recalculate lesson progress if we have content progress (new or existing)
    if (
      mergedContentProgress &&
      Object.keys(mergedContentProgress).length > 0
    ) {
      const fileProgressData = this.calculateLessonProgressFromFiles(
        mergedContentProgress,
        targetLesson.files || [],
      );
      calculatedProgressPercentage = fileProgressData.progressPercentage;
      calculatedCompletionStatus = fileProgressData.completionStatus;
      calculatedTimeSpent = fileProgressData.timeSpent;
    }

    // Update lesson progress with calculated values
    progress.updateLessonProgress(
      updateData.lessonSlug,
      {
        completionStatus: calculatedCompletionStatus,
        progressPercentage: calculatedProgressPercentage,
        timeSpent: calculatedTimeSpent,
        score: updateData.score,
        passed: updateData.passed,
        bookmark: updateData.bookmark,
        completedAt: updateData.completedAt,
        contentProgress: mergedContentProgress,
        scormData: updateData.scormData,
        metadata: updateData.metadata,
        lastAccessed: new Date(),
      },
      finalModuleSlug,
    );

    // Update current lesson
    progress.currentLessonSlug = updateData.lessonSlug;
    progress.currentModuleSlug = finalModuleSlug;

    // Update timestamps
    if (!progress.firstAccessed) {
      progress.firstAccessed = new Date();
    }
    progress.lastAccessed = new Date();

    // Recalculate overall progress
    progress.updateOverallProgress();

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Updated lesson progress for user ${userId}, module ${finalModuleSlug}, lesson ${updateData.lessonSlug} - Progress: ${calculatedProgressPercentage}%, Status: ${calculatedCompletionStatus}`,
    );

    await this.syncEnrollmentCompletion(
      userId,
      updateData.courseId,
      savedProgress,
    );
    return savedProgress;
  }

  /**
   * Track video progress
   */
  async trackVideoProgress(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug: string,
    progressEvent: VideoProgressEvent,
  ): Promise<UnifiedCourseProgress> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);

    // Get or create lesson progress
    const lessonProgress = progress.getLessonProgress(lessonSlug);
    if (!lessonProgress) {
      progress.updateLessonProgress(lessonSlug, {
        completionStatus: UnifiedCompletionStatus.NOT_STARTED,
        progressPercentage: 0,
        timeSpent: 0,
        contentProgress: {},
        scormData: {},
        metadata: {},
      });
    }

    // Update video content progress
    const videoKey = `video_${progressEvent.playbackId}`;
    const currentLesson = progress.lessonProgress[lessonSlug];
    if (!currentLesson.contentProgress) {
      currentLesson.contentProgress = {};
    }

    currentLesson.contentProgress[videoKey] = {
      type: 'video',
      completed: progressEvent.progressPercentage >= 95,
      progressPercentage: progressEvent.progressPercentage,
      timeSpent: Math.floor(progressEvent.currentTime),
      lastAccessed: progressEvent.timestamp,
      metadata: {
        playbackId: progressEvent.playbackId,
        duration: progressEvent.duration,
        lastEvent: progressEvent.eventType,
        engagement: this.calculateEngagementScore(progressEvent),
      },
    };

    // Update lesson progress
    const overallLessonProgress = this.calculateLessonProgress(
      currentLesson.contentProgress,
    );
    progress.updateLessonProgress(lessonSlug, {
      progressPercentage: overallLessonProgress,
      timeSpent: Math.floor(progressEvent.currentTime),
      completionStatus:
        overallLessonProgress >= 95
          ? UnifiedCompletionStatus.COMPLETED
          : UnifiedCompletionStatus.IN_PROGRESS,
      contentProgress: currentLesson.contentProgress,
    });

    // Update current lesson
    progress.currentLessonSlug = lessonSlug;
    progress.currentModuleSlug = moduleSlug;

    // Update timestamps
    if (!progress.firstAccessed) {
      progress.firstAccessed = new Date();
    }
    progress.lastAccessed = new Date();

    // Recalculate overall progress
    progress.updateOverallProgress();

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Tracked video progress for user ${userId}, lesson ${lessonSlug}: ${progressEvent.progressPercentage}%`,
    );

    await this.syncEnrollmentCompletion(userId, courseId, savedProgress);
    return savedProgress;
  }

  /**
   * Get course progress summary
   */
  async getCourseProgressSummary(
    userId: string,
    courseId: string,
  ): Promise<UnifiedCourseProgress> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);
    return progress;
  }

  /**
   * Get lesson progress details
   */
  async getLessonProgress(
    userId: string,
    courseId: string,
    lessonSlug: string,
  ): Promise<any> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);
    const lessonProgress = progress.getLessonProgress(lessonSlug);

    if (!lessonProgress) {
      return null;
    }

    return {
      lessonSlug,
      ...lessonProgress,
      courseId,
      userId,
    };
  }

  /**
   * Get video bookmark
   */
  async getVideoBookmark(
    userId: string,
    courseId: string,
    lessonSlug: string,
    playbackId: string,
  ): Promise<{ currentTime: number; duration: number } | null> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);
    const lessonProgress = progress.getLessonProgress(lessonSlug);

    if (!lessonProgress?.contentProgress) {
      return null;
    }

    const videoKey = `video_${playbackId}`;
    const videoData = lessonProgress.contentProgress[videoKey];

    if (!videoData) {
      return null;
    }

    return {
      currentTime: videoData.timeSpent || 0,
      duration: videoData.metadata?.duration || 0,
    };
  }

  /**
   * Set video bookmark
   */
  async setVideoBookmark(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug: string,
    playbackId: string,
    currentTime: number,
    duration: number,
  ): Promise<void> {
    await this.trackVideoProgress(userId, courseId, lessonSlug, moduleSlug, {
      playbackId,
      currentTime,
      duration,
      progressPercentage: (currentTime / duration) * 100,
      eventType: 'seek',
      timestamp: new Date(),
    });
  }

  /**
   * Get active SCORM sessions
   */
  async getActiveScormSessions(
    userId: string,
    courseId?: string,
  ): Promise<any[]> {
    const where: any = { userId };
    if (courseId) {
      where.courseId = courseId;
    }

    const progressRecords = await this.unifiedProgressRepository.find({
      where,
    });

    const activeSessions: any[] = [];
    progressRecords.forEach((progress) => {
      const sessions = progress.getActiveSessions();
      activeSessions.push(
        ...sessions.map((session) => ({
          ...session,
          courseId: progress.courseId,
          userId: progress.userId,
        })),
      );
    });

    return activeSessions;
  }

  /**
   * Add SCORM session
   */
  async addScormSession(
    userId: string,
    courseId: string,
    sessionData: any,
  ): Promise<UnifiedCourseProgress> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);

    progress.addScormSession({
      sessionId: sessionData.sessionId,
      scoId: sessionData.scoId,
      lessonSlug: sessionData.lessonSlug,
      moduleSlug: sessionData.moduleSlug,
      sessionStatus: sessionData.sessionStatus || 'active',
      completionStatus: sessionData.completionStatus || 'not_attempted',
      successStatus: sessionData.successStatus || 'unknown',
      progressMeasure: sessionData.progressMeasure,
      scoreScaled: sessionData.scoreScaled,
      scoreRaw: sessionData.scoreRaw,
      sessionTime: sessionData.sessionTime,
      totalTime: sessionData.totalTime,
      lessonLocation: sessionData.lessonLocation,
      suspendData: sessionData.suspendData,
      interactions: sessionData.interactions,
      objectives: sessionData.objectives,
      metadata: sessionData.metadata,
      createdAt: new Date(),
      lastAccessed: new Date(),
    });

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Added SCORM session for user ${userId}, course ${courseId}`,
    );

    return savedProgress;
  }

  /**
   * Update SCORM session
   */
  async updateScormSession(
    userId: string,
    courseId: string,
    sessionId: string,
    updates: any,
  ): Promise<UnifiedCourseProgress> {
    const progress = await this.getOrCreateCourseProgress(userId, courseId);

    progress.updateScormSession(sessionId, {
      ...updates,
      lastAccessed: new Date(),
    });

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(`Updated SCORM session ${sessionId} for user ${userId}`);

    return savedProgress;
  }

  /**
   * Get video analytics
   */
  async getVideoAnalytics(
    courseId: string,
    lessonSlug: string,
    playbackId: string,
  ): Promise<any> {
    const progressRecords = await this.unifiedProgressRepository.find({
      where: { courseId },
    });

    const videoKey = `video_${playbackId}`;
    const videoProgressData = progressRecords
      .map(
        (record) =>
          record.getLessonProgress(lessonSlug)?.contentProgress?.[videoKey],
      )
      .filter(Boolean);

    if (videoProgressData.length === 0) {
      return {
        playbackId,
        totalViews: 0,
        averageWatchTime: 0,
        completionRate: 0,
        engagementScore: 0,
        dropOffPoints: [],
      };
    }

    const totalViews = videoProgressData.length;
    const averageWatchTime =
      videoProgressData.reduce((sum, data) => sum + (data?.timeSpent || 0), 0) /
      totalViews;

    const completionRate =
      (videoProgressData.filter((data) => data?.completed).length /
        totalViews) *
      100;
    const engagementScore =
      videoProgressData.reduce(
        (sum, data) => sum + (data?.metadata?.engagement || 0),
        0,
      ) / totalViews;

    return {
      playbackId,
      totalViews,
      averageWatchTime,
      completionRate,
      engagementScore,
      dropOffPoints: [], // Simplified for now
    };
  }

  /**
   * Helper methods
   */
  private calculateTotalLessonsFromManifest(manifest: any): number {
    if (!manifest?.modules) return 0;

    return manifest.modules.reduce((total: number, module: any) => {
      return total + (module.lessons?.length || 0);
    }, 0);
  }

  private calculateLessonProgress(contentProgress: any): number {
    const contentItems = Object.values(contentProgress);
    if (contentItems.length === 0) return 0;

    const totalProgress = contentItems.reduce((sum: number, item: any) => {
      return sum + (item.progressPercentage || 0);
    }, 0);

    return Math.round((totalProgress as number) / contentItems.length);
  }

  /**
   * Calculate lesson progress from individual file progress
   */
  private calculateLessonProgressFromFiles(
    contentProgress: any,
    lessonFiles: any[],
  ): {
    progressPercentage: number;
    completionStatus: UnifiedCompletionStatus;
    timeSpent: number;
  } {
    if (!contentProgress || Object.keys(contentProgress).length === 0) {
      return {
        progressPercentage: 0,
        completionStatus: UnifiedCompletionStatus.NOT_STARTED,
        timeSpent: 0,
      };
    }

    let totalProgress = 0;
    let totalTimeSpent = 0;
    let completedFiles = 0;
    let startedFiles = 0;

    // If we have lesson files from manifest, use them for calculation
    if (lessonFiles && lessonFiles.length > 0) {
      lessonFiles.forEach((file: any) => {
        const fileKey = this.generateFileKey(file);
        const fileProgress = contentProgress[fileKey];

        if (fileProgress) {
          startedFiles++;
          totalProgress += fileProgress.progressPercentage || 0;
          totalTimeSpent += fileProgress.timeSpent || 0;

          // Check if file is completed based on type
          if (this.isFileCompleted(file, fileProgress)) {
            completedFiles++;
          }
        }
      });

      // Calculate overall progress percentage
      const progressPercentage =
        startedFiles > 0 ? Math.round(totalProgress / startedFiles) : 0;

      // Determine completion status
      let completionStatus: UnifiedCompletionStatus;
      if (completedFiles === lessonFiles.length && lessonFiles.length > 0) {
        completionStatus = UnifiedCompletionStatus.COMPLETED;
      } else if (startedFiles > 0) {
        completionStatus = UnifiedCompletionStatus.IN_PROGRESS;
      } else {
        completionStatus = UnifiedCompletionStatus.NOT_STARTED;
      }

      return {
        progressPercentage,
        completionStatus,
        timeSpent: totalTimeSpent,
      };
    } else {
      // Fallback: calculate based on contentProgress data only
      const contentItems = Object.values(contentProgress);

      contentItems.forEach((item: any) => {
        startedFiles++;
        totalProgress += item.progressPercentage || 0;
        totalTimeSpent += item.timeSpent || 0;

        // Check if file is completed based on type and progress
        if (this.isFileCompletedFromProgress(item)) {
          completedFiles++;
        }
      });

      // Calculate overall progress percentage
      const progressPercentage =
        startedFiles > 0 ? Math.round(totalProgress / startedFiles) : 0;

      // Determine completion status based on file completion
      let completionStatus: UnifiedCompletionStatus;
      if (completedFiles === startedFiles && startedFiles > 0) {
        completionStatus = UnifiedCompletionStatus.COMPLETED;
      } else if (startedFiles > 0) {
        completionStatus = UnifiedCompletionStatus.IN_PROGRESS;
      } else {
        completionStatus = UnifiedCompletionStatus.NOT_STARTED;
      }

      return {
        progressPercentage,
        completionStatus,
        timeSpent: totalTimeSpent,
      };
    }
  }

  /**
   * Generate a unique key for a file based on its properties
   */
  private generateFileKey(file: any): string {
    // Use file path if available, otherwise use a combination of type and order
    if (file.path) {
      return file.path;
    }

    // Fallback to type-based key
    const typePrefix = file.type || 'file';
    const order = file.order || 1;
    return `${typePrefix}_${order}`;
  }

  /**
   * Determine if a file is completed based on its type and progress
   */
  private isFileCompleted(file: any, fileProgress: any): boolean {
    if (!fileProgress) return false;

    const fileType = file.type || 'other';
    const progressPercentage = fileProgress.progressPercentage || 0;

    switch (fileType) {
      case 'video':
        // Video is completed if progress >= 95%
        return progressPercentage >= 95;

      case 'quiz':
        // Quiz is completed if it's marked as completed OR if it has high progress
        return fileProgress.completed === true || progressPercentage >= 95;

      case 'lecture':
      case 'document':
        // Reading material is completed if progress >= 95%
        return progressPercentage >= 95;

      case 'assignment':
        // Assignment is completed if it's marked as completed
        return fileProgress.completed === true;

      case 'interactive':
        // Interactive content is completed if progress >= 90%
        return progressPercentage >= 90;

      default:
        // Default: completed if progress >= 95%
        return progressPercentage >= 95;
    }
  }

  /**
   * Determine if a file is completed based on progress data only (fallback method)
   */
  private isFileCompletedFromProgress(fileProgress: any): boolean {
    if (!fileProgress) return false;

    const fileType = fileProgress.type || 'other';
    const progressPercentage = fileProgress.progressPercentage || 0;

    switch (fileType) {
      case 'video':
        // Video is completed if progress >= 95%
        return progressPercentage >= 95;

      case 'quiz':
        // Quiz is completed if it's marked as completed OR if it has high progress
        return fileProgress.completed === true || progressPercentage >= 95;

      case 'lecture':
      case 'document':
        // Reading material is completed if progress >= 95%
        return progressPercentage >= 95;

      case 'assignment':
        // Assignment is completed if it's marked as completed
        return fileProgress.completed === true;

      case 'interactive':
        // Interactive content is completed if progress >= 90%
        return progressPercentage >= 90;

      default:
        // Default: completed if progress >= 95%
        return progressPercentage >= 95;
    }
  }

  private calculateEngagementScore(progressEvent: VideoProgressEvent): number {
    let score = 0;

    // Base score from progress percentage
    score += progressEvent.progressPercentage * 0.6;

    // Bonus for completion
    if (progressEvent.eventType === 'complete') {
      score += 20;
    }

    // Bonus for seeking (indicates active engagement)
    if (progressEvent.eventType === 'seek') {
      score += 10;
    }

    return Math.min(score, 100);
  }

  /**
   * Reset course progress for a user
   */
  async resetCourseProgress(
    userId: string,
    courseId: string,
  ): Promise<UnifiedCourseProgress> {
    // Verify course exists
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Get or create progress record
    const progress = await this.unifiedProgressRepository.findOne({
      where: { userId, courseId },
    });

    if (!progress) {
      throw new NotFoundException(
        'Course progress not found - user may not have started this course',
      );
    }

    // Calculate total lessons from manifest
    const totalLessons = this.calculateTotalLessonsFromManifest(
      course.manifest,
    );

    // Reset all lesson progress to not_started
    const resetLessonProgress: any = {};
    if (course.manifest?.modules) {
      for (const module of course.manifest.modules) {
        if (module.lessons) {
          for (const lesson of module.lessons) {
            // Use moduleSlug:lessonSlug as key if moduleSlug exists
            const key = module.slug
              ? `${module.slug}:${lesson.slug}`
              : lesson.slug;
            resetLessonProgress[key] = {
              completionStatus: UnifiedCompletionStatus.NOT_STARTED,
              progressPercentage: 0,
              timeSpent: 0,
              contentProgress: {},
              scormData: {},
              metadata: {},
            };
          }
        }
      }
    }

    // Reset all course-level fields
    progress.overallProgressPercentage = 0;
    progress.overallCompletionStatus = UnifiedCompletionStatus.NOT_STARTED;
    progress.overallSuccessStatus = UnifiedSuccessStatus.UNKNOWN;
    progress.totalLessons = totalLessons;
    progress.completedLessons = 0;
    progress.inProgressLessons = 0;
    progress.notStartedLessons = totalLessons;
    progress.totalTimeSpent = 0;
    progress.overallScore = undefined as any;
    progress.passingScore = undefined as any;
    progress.passed = undefined as any;
    progress.scormProgressMeasure = 0;
    progress.lessonProgress = resetLessonProgress;
    progress.contentProgress = {};
    progress.scormSessions = {};
    progress.currentLessonSlug = undefined as any;
    progress.currentModuleSlug = undefined as any;
    progress.suspendData = undefined as any;
    progress.bookmark = undefined as any;
    progress.firstAccessed = undefined as any;
    progress.lastAccessed = undefined as any;
    progress.completedAt = undefined as any;
    progress.metadata = {};

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Reset course progress for user ${userId}, course ${courseId}`,
    );

    return savedProgress;
  }

  /**
   * Sync course enrollment to COMPLETED only when:
   * - All lessons in each module are completed, AND
   * - If the course has a post-assessment, the learner has completed it.
   * Otherwise enrollment stays enrolled (in progress).
   */
  private async syncEnrollmentCompletion(
    userId: string,
    courseId: string,
    progress: UnifiedCourseProgress,
  ): Promise<void> {
    if (progress.overallCompletionStatus !== UnifiedCompletionStatus.COMPLETED) {
      return;
    }

    const enrollment = await this.enrollmentRepository.findOne({
      where: { userId, courseId },
    });
    if (!enrollment || enrollment.enrollmentStatus === EnrollmentStatus.COMPLETED) {
      return;
    }

    const postAssessment =
      await this.examsService.getPostAssessmentForCourse(courseId);
    const hasPostAssessment = !!postAssessment;

    if (hasPostAssessment) {
      const postAssessmentCompleted =
        await this.examsService.hasCompletedPostAssessment(userId, courseId);
      if (!postAssessmentCompleted) {
        return; // Stay enrolled (in progress) until post-assessment is done
      }
    }

    enrollment.enrollmentStatus = EnrollmentStatus.COMPLETED;
    if (!enrollment.completionDate) {
      enrollment.completionDate = new Date();
    }
    enrollment.progressPercentage = 100;
    await this.enrollmentRepository.save(enrollment);
    this.logger.log(
      `Enrollment marked completed for user ${userId}, course ${courseId}`,
    );
  }

  /**
   * Validate user enrollment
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
}
