/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ScormSession,
  ScormCompletionStatus,
  ScormSessionStatus,
} from '../entities/scorm-session.entity';
import {
  LessonProgress,
  LessonCompletionStatus,
} from '../entities/lesson-progress.entity';
import { CourseProgressSummary } from '../entities/course-progress-summary.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';

interface FilterOptions {
  completionStatus?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

interface ExportOptions {
  format: string;
  includeDetails: boolean;
}

interface DebugOptions {
  userId?: string;
  courseId?: string;
  limit: number;
}

@Injectable()
export class ScormReportingService {
  private readonly logger = new Logger(ScormReportingService.name);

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
  ) {}

  /**
   * Get comprehensive course analytics
   */
  async getCourseAnalytics(
    courseId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _requestingUserId: string,
  ): Promise<any> {
    // Simplified access validation - in production, implement proper role checking
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Get basic statistics
    const enrollmentStats = await this.getEnrollmentStatistics(courseId);
    const progressStats = await this.getProgressStatistics(courseId);

    return {
      course: {
        courseId: course.courseId,
        title: course.title,
        description: course.description,
      },
      enrollment: enrollmentStats,
      progress: progressStats,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get learner progress for a course
   */
  async getCourseLearnerProgress(
    courseId: string,
    _requestingUserId: string,
    filters: FilterOptions,
  ): Promise<any> {
    const queryBuilder = this.courseProgressRepository
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.user', 'user')
      .leftJoinAndSelect('summary.course', 'course')
      .where('summary.courseId = :courseId', { courseId });

    // Apply filters
    if (filters.completionStatus) {
      queryBuilder.andWhere('summary.overallCompletionStatus = :status', {
        status: filters.completionStatus,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'lastAccessed';
    const sortOrder = filters.sortOrder || 'DESC';

    switch (sortBy) {
      case 'progress':
        queryBuilder.orderBy('summary.overallProgressPercentage', sortOrder);
        break;
      case 'lastAccessed':
        queryBuilder.orderBy('summary.lastAccessed', sortOrder);
        break;
      case 'enrollmentDate':
        queryBuilder.orderBy('summary.firstAccessed', sortOrder);
        break;
      case 'completionDate':
        queryBuilder.orderBy('summary.completedAt', sortOrder);
        break;
      default:
        queryBuilder.orderBy('summary.lastAccessed', sortOrder);
    }

    const learnerProgress = await queryBuilder.getMany();

    const enhancedProgress = learnerProgress.map((progress) => ({
      user: {
        userId: progress.user?.userId,
        firstName: progress.user?.firstName,
        lastName: progress.user?.lastName,
        email: progress.user?.email,
        username: progress.user?.username,
      },
      progress: {
        overallProgress: progress.overallProgressPercentage,
        completionStatus: progress.overallCompletionStatus,
        successStatus: progress.overallSuccessStatus,
        completedLessons: progress.completedLessons,
        totalLessons: progress.totalLessons,
        totalTimeSpent: progress.totalTimeSpent,
        firstAccessed: progress.firstAccessed,
        lastAccessed: progress.lastAccessed,
        completedAt: progress.completedAt,
      },
    }));

    return {
      courseId,
      totalLearners: enhancedProgress.length,
      learners: enhancedProgress,
      filters: filters,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get lesson-specific analytics
   */
  async getLessonAnalytics(
    courseId: string,
    lessonSlug: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _requestingUserId: string,
  ): Promise<any> {
    const lessonProgress = await this.lessonProgressRepository.find({
      where: { courseId, lessonSlug },
      relations: ['user'],
    });

    if (lessonProgress.length === 0) {
      return {
        courseId,
        lessonSlug,
        message: 'No progress data found for this lesson',
        analytics: null,
      };
    }

    const totalLearners = lessonProgress.length;
    const completedCount = lessonProgress.filter(
      (p) => p.completionStatus === LessonCompletionStatus.COMPLETED,
    ).length;

    const averageProgress =
      lessonProgress.reduce((sum, p) => sum + p.progressPercentage, 0) /
      totalLearners;

    return {
      courseId,
      lessonSlug,
      lessonTitle: lessonProgress[0]?.lessonTitle || lessonSlug,
      analytics: {
        completion: {
          totalLearners,
          completed: completedCount,
          completionRate: (completedCount / totalLearners) * 100,
        },
        progress: {
          averageProgress: Math.round(averageProgress * 100) / 100,
        },
      },
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get individual learner progress
   */
  async getLearnerProgress(
    learnerId: string,
    _requestingUserId: string,
    courseId?: string,
  ): Promise<any> {
    const learner = await this.userRepository.findOne({
      where: { userId: learnerId },
    });

    if (!learner) {
      throw new NotFoundException('Learner not found');
    }

    const courseFilter: { userId: string; courseId?: string } = {
      userId: learnerId,
    };
    if (courseId) {
      courseFilter.courseId = courseId;
    }

    const courseProgress = await this.courseProgressRepository.find({
      where: courseFilter,
      relations: ['course'],
      order: { lastAccessed: 'DESC' },
    });

    return {
      learner: {
        userId: learner.userId,
        firstName: learner.firstName,
        lastName: learner.lastName,
        email: learner.email,
        username: learner.username,
      },
      courseProgress: courseProgress.map((progress) => ({
        course: {
          courseId: progress.course?.courseId,
          title: progress.course?.title,
          description: progress.course?.description,
        },
        overallProgress: {
          completionStatus: progress.overallCompletionStatus,
          successStatus: progress.overallSuccessStatus,
          progressPercentage: progress.overallProgressPercentage,
          completedLessons: progress.completedLessons,
          totalLessons: progress.totalLessons,
          totalTimeSpent: progress.totalTimeSpent,
          firstAccessed: progress.firstAccessed,
          lastAccessed: progress.lastAccessed,
          completedAt: progress.completedAt,
        },
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get instructor dashboard data
   */
  async getInstructorDashboard(
    instructorId: string,
    timeframe?: string,
  ): Promise<any> {
    // Simplified implementation - get courses where user is instructor or creator
    const instructorCourses = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.creator', 'creator')
      .where(
        'instructor.userId = :instructorId OR creator.userId = :instructorId',
        {
          instructorId,
        },
      )
      .getMany();

    return {
      instructor: { userId: instructorId },
      timeframe: timeframe || 'all',
      courses: instructorCourses.map((course) => ({
        courseId: course.courseId,
        title: course.title,
      })),
      summary: {
        totalCourses: instructorCourses.length,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Export course progress data
   */
  async exportCourseProgress(
    courseId: string,
    _requestingUserId: string,
    options: ExportOptions,
  ): Promise<any> {
    const progressData = await this.getCourseLearnerProgress(
      courseId,
      _requestingUserId,
      {},
    );

    if (options.format === 'json') {
      return {
        format: 'json',
        data: progressData,
        exportedAt: new Date().toISOString(),
      };
    }

    // Generate CSV format
    const csvHeaders = [
      'User ID',
      'Username',
      'First Name',
      'Last Name',
      'Email',
      'Overall Progress (%)',
      'Completion Status',
    ];

    const csvRows = progressData.learners.map((learner) => [
      learner.user.userId,
      learner.user.username,
      learner.user.firstName || '',
      learner.user.lastName || '',
      learner.user.email,
      learner.progress.overallProgress,
      learner.progress.completionStatus,
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map((row) => row.map((cell) => `"${cell || ''}"`).join(','))
      .join('\n');

    return {
      format: 'csv',
      filename: `course-${courseId}-progress-${new Date().toISOString().split('T')[0]}.csv`,
      content: csvContent,
      exportedAt: new Date().toISOString(),
    };
  }

  /**
   * Get system health metrics
   */
  async getSystemHealthMetrics(): Promise<any> {
    const [totalSessions, activeSessions, totalProgress] = await Promise.all([
      this.scormSessionRepository.count(),
      this.scormSessionRepository.count({
        where: { sessionStatus: ScormSessionStatus.ACTIVE },
      }),
      this.courseProgressRepository.count(),
    ]);

    return {
      system: {
        totalSessions,
        activeSessions,
        totalProgress,
        healthScore: totalSessions > 0 ? 100 : 0,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get debug session data
   */
  async getDebugSessions(options: DebugOptions): Promise<any> {
    const queryBuilder = this.scormSessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .leftJoinAndSelect('session.course', 'course')
      .orderBy('session.lastAccessed', 'DESC')
      .limit(options.limit);

    if (options.userId) {
      queryBuilder.andWhere('session.userId = :userId', {
        userId: options.userId,
      });
    }

    if (options.courseId) {
      queryBuilder.andWhere('session.courseId = :courseId', {
        courseId: options.courseId,
      });
    }

    const sessions = await queryBuilder.getMany();

    return {
      sessions: sessions.map((session) => ({
        id: session.id,
        sessionId: session.sessionId,
        user: {
          userId: session.user?.userId,
          username: session.user?.username,
          email: session.user?.email,
        },
        course: {
          courseId: session.course?.courseId,
          title: session.course?.title,
        },
        scoId: session.scoId,
        lessonSlug: session.lessonSlug,
        sessionStatus: session.sessionStatus,
        completionStatus: session.completionStatus,
        progressMeasure: session.progressMeasure,
        lastAccessed: session.lastAccessed,
        createdAt: session.createdAt,
      })),
      filters: options,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Private helper methods
   */

  private async getEnrollmentStatistics(courseId: string): Promise<any> {
    const enrollments = await this.enrollmentRepository.find({
      where: { courseId },
    });

    const totalEnrollments = enrollments.length;
    const activeEnrollments = enrollments.filter(
      (e) => e.enrollmentStatus?.toString() === 'enrolled',
    ).length;
    const completedEnrollments = enrollments.filter(
      (e) => e.enrollmentStatus?.toString() === 'completed',
    ).length;

    return {
      total: totalEnrollments,
      active: activeEnrollments,
      completed: completedEnrollments,
      completionRate:
        totalEnrollments > 0
          ? (completedEnrollments / totalEnrollments) * 100
          : 0,
    };
  }

  private async getProgressStatistics(courseId: string): Promise<any> {
    const progressSummaries = await this.courseProgressRepository.find({
      where: { courseId },
    });

    const totalLearners = progressSummaries.length;
    const completedLearners = progressSummaries.filter(
      (p) => p.overallCompletionStatus === ScormCompletionStatus.COMPLETED,
    ).length;

    const averageProgress =
      totalLearners > 0
        ? progressSummaries.reduce(
            (sum, p) => sum + p.overallProgressPercentage,
            0,
          ) / totalLearners
        : 0;

    return {
      totalLearners,
      completed: completedLearners,
      averageProgress: Math.round(averageProgress * 100) / 100,
      completionRate:
        totalLearners > 0 ? (completedLearners / totalLearners) * 100 : 0,
    };
  }
}
