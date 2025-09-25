import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScormProgressService } from './scorm-progress.service';
import { ScormSession } from '../entities/scorm-session.entity';
import { LessonProgress } from '../entities/lesson-progress.entity';

export interface VideoProgressEvent {
  playbackId: string;
  currentTime: number;
  duration: number;
  progressPercentage: number;
  eventType: 'play' | 'pause' | 'seek' | 'complete' | 'progress';
  timestamp: Date;
  sessionId?: string;
}

export interface VideoAnalyticsData {
  playbackId: string;
  totalViews: number;
  averageWatchTime: number;
  completionRate: number;
  engagementScore: number;
  dropOffPoints: number[];
}

@Injectable()
export class VideoAnalyticsService {
  private readonly logger = new Logger(VideoAnalyticsService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly scormProgressService: ScormProgressService,
    @InjectRepository(ScormSession)
    private readonly scormSessionRepository: Repository<ScormSession>,
    @InjectRepository(LessonProgress)
    private readonly lessonProgressRepository: Repository<LessonProgress>,
  ) {}

  /**
   * Track video progress and update SCORM session
   */
  async trackVideoProgress(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug: string,
    progressEvent: VideoProgressEvent,
  ): Promise<void> {
    try {
      this.logger.log(
        `Tracking video progress for user ${userId}, course ${courseId}, lesson ${lessonSlug}`,
      );

      // Get or create active SCORM session
      const session = await this.getOrCreateActiveSession(
        userId,
        courseId,
        lessonSlug,
        moduleSlug,
        progressEvent.playbackId,
      );

      // Update SCORM session with video progress
      await this.updateScormSessionWithVideoProgress(session, progressEvent);

      // Update lesson progress with video-specific data
      await this.updateLessonProgressWithVideoData(
        userId,
        courseId,
        lessonSlug,
        moduleSlug,
        progressEvent,
      );

      this.logger.log(
        `Successfully tracked video progress: ${progressEvent.progressPercentage}%`,
      );
    } catch (error) {
      this.logger.error('Error tracking video progress:', error);
      throw error;
    }
  }

  /**
   * Get or create active SCORM session for video tracking
   */
  private async getOrCreateActiveSession(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug: string,
    playbackId: string,
  ): Promise<ScormSession> {
    // Try to find existing active session
    let session = await this.scormSessionRepository.findOne({
      where: {
        userId,
        courseId,
        lessonSlug,
        sessionStatus: 'active' as any,
      },
    });

    if (!session) {
      // Create new session if none exists
      session = await this.scormProgressService.initializeScormSession(userId, {
        courseId,
        scoId: `video_${playbackId}`,
        lessonSlug,
        moduleSlug,
        completionStatus: 'incomplete' as any,
        successStatus: 'unknown' as any,
        progressMeasure: 0,
        lessonLocation: 'video_start',
        lessonMode: 'normal',
        credit: 'credit',
        metadata: {
          playbackId,
          contentType: 'video',
        },
      });
    }

    return session;
  }

  /**
   * Update SCORM session with video progress data
   */
  private async updateScormSessionWithVideoProgress(
    session: ScormSession,
    progressEvent: VideoProgressEvent,
  ): Promise<void> {
    const progressMeasure = progressEvent.progressPercentage / 100;
    const completionStatus = progressEvent.progressPercentage >= 95 ? 'completed' : 'incomplete';

    await this.scormProgressService.updateScormProgress(session.userId, {
      sessionId: session.sessionId,
      completionStatus: completionStatus as any,
      successStatus: completionStatus === 'completed' ? 'passed' as any : 'unknown' as any,
      progressMeasure,
      sessionTime: Math.floor(progressEvent.currentTime),
      lessonLocation: `video_${Math.floor(progressEvent.currentTime)}`,
      suspendData: JSON.stringify({
        playbackId: progressEvent.playbackId,
        currentTime: progressEvent.currentTime,
        duration: progressEvent.duration,
        lastEvent: progressEvent.eventType,
        timestamp: progressEvent.timestamp,
      }),
      metadata: {
        ...session.metadata,
        videoProgress: {
          playbackId: progressEvent.playbackId,
          currentTime: progressEvent.currentTime,
          duration: progressEvent.duration,
          progressPercentage: progressEvent.progressPercentage,
          lastEvent: progressEvent.eventType,
          lastUpdated: progressEvent.timestamp,
        },
      },
    });
  }

  /**
   * Update lesson progress with video-specific data
   */
  private async updateLessonProgressWithVideoData(
    userId: string,
    courseId: string,
    lessonSlug: string,
    moduleSlug: string,
    progressEvent: VideoProgressEvent,
  ): Promise<void> {
    // Get existing lesson progress
    let lessonProgress = await this.lessonProgressRepository.findOne({
      where: {
        userId,
        courseId,
        lessonSlug,
      },
    });

    if (!lessonProgress) {
      // Initialize lesson progress if it doesn't exist
      lessonProgress = await this.scormProgressService.initializeLessonProgress(
        userId,
        courseId,
        lessonSlug,
        moduleSlug,
      );
    }

    // Update content progress with video data
    const videoKey = `video_${progressEvent.playbackId}`;
    const existingContentProgress = lessonProgress.contentProgress || {};
    
    const updatedContentProgress = {
      ...existingContentProgress,
      [videoKey]: {
        type: 'video' as any,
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
      },
    };

    // Calculate overall lesson progress
    const overallProgress = this.calculateOverallLessonProgress(updatedContentProgress);
    const completionStatus = overallProgress >= 95 ? 'completed' as any : 'in_progress' as any;

    await this.scormProgressService.updateLessonProgress(userId, {
      courseId,
      lessonSlug,
      moduleSlug,
      completionStatus,
      progressPercentage: overallProgress,
      timeSpent: Math.floor(progressEvent.currentTime),
      contentProgress: updatedContentProgress,
      scormData: {
        completionStatus,
        progressMeasure: overallProgress / 100,
        suspendData: JSON.stringify({
          videoProgress: {
            playbackId: progressEvent.playbackId,
            currentTime: progressEvent.currentTime,
            duration: progressEvent.duration,
            progressPercentage: progressEvent.progressPercentage,
          },
        }),
        lessonLocation: `video_${Math.floor(progressEvent.currentTime)}`,
        sessionTime: Math.floor(progressEvent.currentTime),
        totalTime: Math.floor(progressEvent.duration),
      },
    });
  }

  /**
   * Calculate engagement score based on video interaction
   */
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
   * Calculate overall lesson progress from content progress
   */
  private calculateOverallLessonProgress(contentProgress: any): number {
    const contentItems = Object.values(contentProgress);
    if (contentItems.length === 0) return 0;

    const totalProgress = contentItems.reduce((sum: number, item: any) => {
      return sum + (item.progressPercentage || 0);
    }, 0);

    return (totalProgress as number) / contentItems.length;
  }

  /**
   * Get video analytics for a specific playback ID
   */
  async getVideoAnalytics(
    courseId: string,
    lessonSlug: string,
    playbackId: string,
  ): Promise<VideoAnalyticsData> {
    try {
      // Get all lesson progress records for this video
      const lessonProgressRecords = await this.lessonProgressRepository.find({
        where: {
          courseId,
          lessonSlug,
        },
      });

      const videoKey = `video_${playbackId}`;
      const videoProgressData = lessonProgressRecords
        .map(record => record.contentProgress?.[videoKey])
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
      const averageWatchTime = videoProgressData.reduce(
        (sum, data) => sum + (data.timeSpent || 0),
        0,
      ) / totalViews;
      
      const completionRate = (videoProgressData.filter(data => data.completed).length / totalViews) * 100;
      const engagementScore = videoProgressData.reduce(
        (sum, data) => sum + (data.metadata?.engagement || 0),
        0,
      ) / totalViews;

      // Calculate drop-off points (simplified - in real implementation, you'd analyze time-based data)
      const dropOffPoints = this.calculateDropOffPoints(videoProgressData);

      return {
        playbackId,
        totalViews,
        averageWatchTime,
        completionRate,
        engagementScore,
        dropOffPoints,
      };
    } catch (error) {
      this.logger.error('Error getting video analytics:', error);
      throw error;
    }
  }

  /**
   * Calculate drop-off points in video
   */
  private calculateDropOffPoints(videoProgressData: any[]): number[] {
    // Simplified implementation - in real scenario, you'd analyze time-based data
    // to identify where users typically stop watching
    const timePoints = videoProgressData
      .map(data => data.timeSpent)
      .filter(Boolean)
      .sort((a, b) => a - b);

    if (timePoints.length === 0) return [];

    // Find common drop-off points (where many users stop)
    const dropOffPoints: number[] = [];
    const threshold = 0.1; // 10% of users

    for (let i = 0; i < timePoints.length - 1; i++) {
      const currentTime = timePoints[i];
      const nextTime = timePoints[i + 1];
      
      if (nextTime - currentTime > 30) { // 30 second gap
        dropOffPoints.push(currentTime);
      }
    }

    return dropOffPoints.slice(0, 5); // Return top 5 drop-off points
  }

  /**
   * Get video bookmark/resume position
   */
  async getVideoBookmark(
    userId: string,
    courseId: string,
    lessonSlug: string,
    playbackId: string,
  ): Promise<{ currentTime: number; duration: number } | null> {
    try {
      const lessonProgress = await this.lessonProgressRepository.findOne({
        where: {
          userId,
          courseId,
          lessonSlug,
        },
      });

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
    } catch (error) {
      this.logger.error('Error getting video bookmark:', error);
      return null;
    }
  }

  /**
   * Set video bookmark/resume position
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
    try {
      await this.trackVideoProgress(userId, courseId, lessonSlug, moduleSlug, {
        playbackId,
        currentTime,
        duration,
        progressPercentage: (currentTime / duration) * 100,
        eventType: 'seek',
        timestamp: new Date(),
      });
    } catch (error) {
      this.logger.error('Error setting video bookmark:', error);
      throw error;
    }
  }
}
