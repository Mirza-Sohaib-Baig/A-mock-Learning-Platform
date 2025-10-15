import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  UnifiedCourseProgress,
  UnifiedCompletionStatus,
  UnifiedSuccessStatus,
} from '../entities/unified-course-progress.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';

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
    const targetModule = manifest.modules.find(
      (m: any) => m.slug === updateData.moduleSlug,
    );

    if (!targetModule) {
      throw new NotFoundException(
        `Module '${updateData.moduleSlug}' not found in course`,
      );
    }

    const targetLesson = targetModule.lessons?.find(
      (l: any) => l.slug === updateData.lessonSlug,
    );

    if (!targetLesson) {
      throw new NotFoundException(
        `Lesson '${updateData.lessonSlug}' not found in module '${updateData.moduleSlug}'`,
      );
    }

    // Update lesson progress with safe values
    progress.updateLessonProgress(updateData.lessonSlug, {
      completionStatus: updateData.completionStatus,
      progressPercentage: updateData.progressPercentage || 0,
      timeSpent: updateData.timeSpent || 0,
      score: updateData.score,
      passed: updateData.passed,
      bookmark: updateData.bookmark,
      completedAt: updateData.completedAt,
      contentProgress: updateData.contentProgress,
      scormData: updateData.scormData,
      metadata: updateData.metadata,
      lastAccessed: new Date(),
    });

    // Update current lesson
    progress.currentLessonSlug = updateData.lessonSlug;
    progress.currentModuleSlug = updateData.moduleSlug;

    // Update timestamps
    if (!progress.firstAccessed) {
      progress.firstAccessed = new Date();
    }
    progress.lastAccessed = new Date();

    // Recalculate overall progress
    progress.updateOverallProgress();

    const savedProgress = await this.unifiedProgressRepository.save(progress);
    this.logger.log(
      `Updated lesson progress for user ${userId}, module ${updateData.moduleSlug}, lesson ${updateData.lessonSlug}`,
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
