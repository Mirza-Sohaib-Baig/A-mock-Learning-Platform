import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, In, IsNull, Not } from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { CourseProgress } from '../resources/entities/course-progress.entity';
import {
  LearnerActivity,
  ActivityType,
} from '../entities/learner-activity.entity';
import {
  LearnerDashboardResponseDto,
  ResumeCourseDtoResponse,
  OverviewStatsDto,
  ActivityHoursResponseDto,
  ActivityDataPointDto,
  EnrolledCourseDto,
  AssignmentDto,
} from '../dto/learner-dashboard-response.dto';
import {
  ActivityHoursFilterDto,
  AssignmentsFilterDto,
  TrackCourseTimeDto,
} from '../dto/learner-dashboard-filter.dto';
import {
  LearnerDashboardMetricsDto,
  TimeSpentBreakdownDto,
  TimeSpentByCourseItemDto,
} from '../dto/learner-dashboard-metrics.dto';
import {
  UnifiedCourseProgress,
  UnifiedCompletionStatus,
} from '../../scorm-progress/entities/unified-course-progress.entity';
import { CoursesService } from '../../courses/services/courses.service';

@Injectable()
export class LearnerDashboardService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(CourseEnrollment)
    private readonly courseEnrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(CourseProgress)
    private readonly courseProgressRepository: Repository<CourseProgress>,
    @InjectRepository(LearnerActivity)
    private readonly learnerActivityRepository: Repository<LearnerActivity>,
    @InjectRepository(UnifiedCourseProgress)
    private readonly unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    private readonly coursesService: CoursesService,
  ) {}

  async getDashboardData(userId: string): Promise<LearnerDashboardResponseDto> {
    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get all dashboard data in parallel
    const [
      resumeCourse,
      overview,
      activityHours,
      enrolledCourses,
      assignments,
    ] = await Promise.all([
      this.getResumeCourse(userId),
      this.getOverviewStats(userId),
      this.getActivityHours(userId, {}),
      this.getEnrolledCourses(userId),
      this.getAssignments(userId, {}),
    ]);

    return {
      resumeCourse,
      overview,
      activityHours,
      enrolledCourses,
      assignments,
      webinars: [], // Webinars removed - use Events API with type=webinar instead
    };
  }

  async getResumeCourse(
    userId: string,
  ): Promise<ResumeCourseDtoResponse | undefined> {
    // Get the most recently accessed course that is not completed
    const courseProgress = await this.courseProgressRepository
      .createQueryBuilder('cp')
      .leftJoinAndSelect('cp.course', 'course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoin(
        'course_enrollments',
        'ce',
        'ce.courseId = course.courseId AND ce.userId = :userId',
        { userId },
      )
      .where('cp.userId = :userId', { userId })
      .andWhere('ce.enrollmentStatus = :status', {
        status: EnrollmentStatus.ENROLLED,
      })
      .orderBy('cp.lastAccessed', 'DESC')
      .getOne();

    if (!courseProgress || !courseProgress.course) {
      return undefined;
    }

    const course = courseProgress.course;

    // Get enrollment details
    const enrollment = await this.courseEnrollmentRepository.findOne({
      where: {
        userId,
        courseId: course.courseId,
      },
    });

    // Get recent activity for this course (last 10 activities)
    const recentActivity = await this.learnerActivityRepository.find({
      where: {
        userId,
        courseId: course.courseId,
      },
      order: {
        activityDate: 'DESC',
      },
      take: 10,
    });

    const progressPercentage = this.calculateProgressPercentage(
      courseProgress.progressDetails,
    );

    // Enhanced progress details from manifest and progress data
    const progressDetails = this.extractProgressDetails(
      courseProgress.progressDetails,
      course.manifest,
    );

    return {
      courseId: course.courseId,
      title: course.title || 'Untitled Course',
      description: course.description || undefined,
      imageUrl: course.imageUrl || undefined,
      progressPercentage,
      lastAccessed: courseProgress.lastAccessed || new Date(),
      instructorName:
        course.instructor?.firstName && course.instructor?.lastName
          ? `${course.instructor.firstName} ${course.instructor.lastName}`
          : course.instructor?.email,
      level: course.level || undefined,
      duration: course.duration || undefined,
      deliveryMode: course.deliveryMode || undefined,
      language: course.language || undefined,
      githubRepoUrl: course.githubRepoUrl || undefined,
      bucketUrl: course.bucketUrl || undefined,
      manifest: course.manifest || undefined,
      dateCreated: course.dateCreated || undefined,
      updatedAt: course.updatedAt || undefined,
      instructor: course.instructor
        ? {
            userId: course.instructor.userId,
            firstName: course.instructor.firstName || undefined,
            lastName: course.instructor.lastName || undefined,
            email: course.instructor.email,
            profileImageUrl: course.instructor.imageUrl || undefined,
          }
        : undefined,
      enrollment: enrollment
        ? {
            enrollmentId: enrollment.enrollmentId,
            enrollmentDate: enrollment.enrollmentDate,
            enrollmentStatus: enrollment.enrollmentStatus,
            completionDate: enrollment.completionDate || undefined,
          }
        : undefined,
      progressDetails,
      recentActivity: recentActivity.map((activity) => ({
        activityType: activity.activityType,
        description: activity.activityDescription || activity.activityType,
        date: activity.activityDate,
        durationMinutes: activity.durationMinutes,
      })),
    };
  }

  async getOverviewStats(userId: string): Promise<OverviewStatsDto> {
    const [
      ongoingCourses,
      completedCourses,
      certificatesEarned,
      totalLearningHours,
    ] = await Promise.all([
      this.courseEnrollmentRepository.count({
        where: {
          userId,
          enrollmentStatus: EnrollmentStatus.ENROLLED,
        },
      }),
      this.courseEnrollmentRepository.count({
        where: {
          userId,
          enrollmentStatus: EnrollmentStatus.COMPLETED,
        },
      }),
      // For now, return 0 for certificates - can be implemented later with proper certification tracking
      Promise.resolve(0),
      this.getTotalLearningHours(userId),
    ]);

    return {
      ongoingCourses,
      certificatesEarned,
      completedCourses,
      totalLearningHours,
    };
  }

  /**
   * Learner dashboard metrics requested by frontend (single payload for top cards)
   */
  async getLearnerDashboardMetrics(userId: string): Promise<LearnerDashboardMetricsDto> {
    // Verify user exists
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [
      ongoingEnrolledCourses,
      activeEnrolledCourses,
      completedCourses,
      unifiedTime,
      progressesWithCourse,
    ] = await Promise.all([
      // Ongoing enrolled courses: exclude dropped/suspended, include enrolled + completed
      this.courseEnrollmentRepository.count({
        where: {
          userId,
          enrollmentStatus: In([EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED]),
        },
      }),
      // Active enrolled courses: enrolled only (exclude completed/dropped/suspended)
      this.courseEnrollmentRepository.count({
        where: {
          userId,
          enrollmentStatus: EnrollmentStatus.ENROLLED,
        },
      }),
      this.courseEnrollmentRepository.count({
        where: {
          userId,
          enrollmentStatus: EnrollmentStatus.COMPLETED,
        },
      }),
      this.getUnifiedTimeAggregates(userId),
      this.unifiedProgressRepository.find({
        where: { userId },
        relations: ['course'],
      }),
    ]);

    // Certificates: no dedicated table in this codebase yet, so derive 1-per-completed-course
    const certificatesEarned = completedCourses;

    const round3 = (n: number) => Math.round(n * 1000) / 1000;
    const timeSpentByCourse: TimeSpentByCourseItemDto[] = progressesWithCourse.map(
      (p) => {
        const isComplete =
          Number(p.overallProgressPercentage) >= 100 ||
          p.overallCompletionStatus === UnifiedCompletionStatus.COMPLETED;
        const spentSeconds = p.totalTimeSpent || 0;
        const estimatedSeconds = p.estimatedTotalTime ?? 0;
        // When complete, show full hours: use max of time spent and estimated total so "poray" hours dikhain
        const hoursWhenComplete =
          estimatedSeconds > 0
            ? Math.max(spentSeconds, estimatedSeconds) / 3600
            : spentSeconds / 3600;
        const hours = isComplete ? hoursWhenComplete : spentSeconds / 3600;
        const status: 'complete' | 'in_progress' | 'not_started' = isComplete
          ? 'complete'
          : p.overallCompletionStatus === UnifiedCompletionStatus.NOT_STARTED
            ? 'not_started'
            : 'in_progress';
        const durationMinutes = p.course?.duration ?? null;
        const courseDurationHours =
          durationMinutes != null && durationMinutes > 0
            ? round3(durationMinutes / 60)
            : null;
        return {
          courseId: p.course?.courseId ?? '',
          courseTitle: p.course?.title ?? 'Untitled Course',
          hours: round3(hours),
          status,
          courseDurationMinutes: durationMinutes,
          courseDurationHours,
        };
      },
    );

    return {
      ongoingEnrolledCourses,
      activeEnrolledCourses,
      certificatesEarned,
      completedCourses,
      recentActivityHours: unifiedTime.recentHours,
      recentActivityTrend: {
        range: 'last7Days',
        data: unifiedTime.recentTrend,
        totalHours: unifiedTime.recentTrendTotalHours,
      },
      timeSpentByCourse,
      timeSpent: {
        totalHours: unifiedTime.totalHours,
        daily: unifiedTime.daily,
        weekly: unifiedTime.weekly,
        monthly: unifiedTime.monthly,
      },
    };
  }

  private async getTimeSpentBreakdown(userId: string): Promise<TimeSpentBreakdownDto> {
    const unifiedTime = await this.getUnifiedTimeAggregates(userId);
    return {
      totalHours: unifiedTime.totalHours,
      daily: unifiedTime.daily,
      weekly: unifiedTime.weekly,
      monthly: unifiedTime.monthly,
    };
  }
  /**
   * Aggregate time information from course_progress_unified for a learner.
   * - totalHours: sum of total_time_spent (seconds) across all courses, converted to hours
   * - recentHours: sum of total_time_spent for courses whose last_accessed is in the last 7 days
   * - daily/weekly/monthly: buckets based on lesson lastAccessed timestamps
   */
  private async getUnifiedTimeAggregates(userId: string): Promise<{
    totalHours: number;
    recentHours: number;
    daily: number;
    weekly: number;
    monthly: number;
    recentTrend: Array<{ date: string; hours: number }>;
    recentTrendTotalHours: number;
  }> {
    const progresses = await this.unifiedProgressRepository.find({
      where: { userId },
    });

    if (!progresses.length) {
      return {
        totalHours: 0,
        recentHours: 0,
        daily: 0,
        weekly: 0,
        monthly: 0,
        recentTrend: [],
        recentTrendTotalHours: 0,
      };
    }

    const round3 = (n: number) => Math.round(n * 1000) / 1000;
    const now = new Date();
    const dailyCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // last 30 days
    const weeklyCutoff = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000); // last 12 weeks
    const monthlyCutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000); // last 12 months

    // Recent activity trend (bar chart): last 7 calendar days (UTC buckets)
    const trendDays = 7;
    const msPerDay = 24 * 60 * 60 * 1000;
    const startOfTodayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const trendStart = new Date(startOfTodayUtc.getTime() - (trendDays - 1) * msPerDay);
    const recentCutoff = trendStart; // align recentActivityHours with trend window
    const trendSecondsByDate = new Map<string, number>();
    for (let i = 0; i < trendDays; i++) {
      const d = new Date(trendStart.getTime() + i * msPerDay);
      trendSecondsByDate.set(d.toISOString().slice(0, 10), 0);
    }

    let totalSeconds = 0;
    let recentSeconds = 0;

    let dailySeconds = 0;
    let weeklySeconds = 0;
    let monthlySeconds = 0;

    for (const progress of progresses) {
      // Sum course-level total time (seconds)
      totalSeconds += progress.totalTimeSpent || 0;

      // Recent hours: use total_time_spent for courses accessed in last 7 days (course-level last_accessed)
      const courseLastAccessed = progress.lastAccessed
        ? progress.lastAccessed instanceof Date
          ? progress.lastAccessed
          : new Date(progress.lastAccessed as string)
        : null;
      if (courseLastAccessed && courseLastAccessed >= recentCutoff && courseLastAccessed <= now) {
        recentSeconds += progress.totalTimeSpent || 0;
      }

      const lessonProgress: any = (progress as any).lessonProgress || {};
      const lessons = Object.values(lessonProgress) as Array<{
        timeSpent?: number;
        lastAccessed?: Date | string;
      }>;

      for (const lesson of lessons) {
        const seconds = lesson.timeSpent || 0;
        if (!seconds) continue;

        // Include lessons without lastAccessed: use 'now' so they count in current windows (in-progress)
        const lastAccessedRaw = lesson.lastAccessed;
        let lastAccessed: Date;
        if (lastAccessedRaw != null && lastAccessedRaw !== '') {
          lastAccessed =
            lastAccessedRaw instanceof Date
              ? lastAccessedRaw
              : new Date(lastAccessedRaw as string);
          if (Number.isNaN(lastAccessed.getTime())) lastAccessed = now;
        } else {
          lastAccessed = now;
        }

        // Trend buckets (last 7 calendar days, UTC)
        if (lastAccessed >= trendStart && lastAccessed <= now) {
          const dateKey = lastAccessed.toISOString().slice(0, 10);
          if (trendSecondsByDate.has(dateKey)) {
            trendSecondsByDate.set(
              dateKey,
              (trendSecondsByDate.get(dateKey) || 0) + seconds,
            );
          }
        }

        // Daily window (last 30 days)
        if (lastAccessed >= dailyCutoff && lastAccessed <= now) {
          dailySeconds += seconds;
        }

        // Weekly window (last 12 weeks)
        if (lastAccessed >= weeklyCutoff && lastAccessed <= now) {
          weeklySeconds += seconds;
        }

        // Monthly window (last 12 months)
        if (lastAccessed >= monthlyCutoff && lastAccessed <= now) {
          monthlySeconds += seconds;
        }
      }
    }

    const totalHours = round3(totalSeconds / 3600);
    const recentHours = round3(recentSeconds / 3600);
    const daily = round3(dailySeconds / 3600);
    const weekly = round3(weeklySeconds / 3600);
    const monthly = round3(monthlySeconds / 3600);

    const recentTrend = Array.from(trendSecondsByDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, seconds]) => ({
        date,
        hours: round3(seconds / 3600),
      }));
    const recentTrendTotalHours = round3(
      recentTrend.reduce((sum, p) => sum + p.hours, 0),
    );

    return {
      totalHours,
      recentHours,
      daily,
      weekly,
      monthly,
      recentTrend,
      recentTrendTotalHours,
    };
  }

  async getActivityHours(
    userId: string,
    filter: ActivityHoursFilterDto,
  ): Promise<ActivityHoursResponseDto> {
    const { filterBy = 'month', startDate, endDate, month, year } = filter;

    let dateRange: { start: Date; end: Date };

    // Determine date range based on filter
    switch (filterBy) {
      case 'custom':
        if (!startDate || !endDate) {
          throw new Error(
            'Start date and end date are required for custom filter',
          );
        }
        dateRange = {
          start: new Date(startDate),
          end: new Date(endDate),
        };
        break;

      case 'year':
        const targetYear = year || new Date().getFullYear();
        dateRange = {
          start: new Date(targetYear, 0, 1),
          end: new Date(targetYear, 11, 31, 23, 59, 59),
        };
        break;

      case 'month':
      default:
        const targetMonth = month || new Date().getMonth() + 1;
        const targetYearForMonth = year || new Date().getFullYear();
        dateRange = {
          start: new Date(targetYearForMonth, targetMonth - 1, 1),
          end: new Date(targetYearForMonth, targetMonth, 0, 23, 59, 59),
        };
        break;
    }

    // Debug: Log the date range being used
    console.log('🔍 Activity Hours Debug:', {
      userId,
      dateRange: {
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString(),
      },
      filterBy,
    });

    // Get activity data for the date range
    const activities = await this.learnerActivityRepository
      .createQueryBuilder('la')
      .select([
        'DATE(la.activityDate) as date',
        'SUM(la.durationMinutes) as totalMinutes',
      ])
      .where('la.userId = :userId', { userId })
      .andWhere('la.activityDate BETWEEN :start AND :end', {
        start: dateRange.start,
        end: dateRange.end,
      })
      .groupBy('DATE(la.activityDate)')
      .orderBy('date', 'ASC')
      .getRawMany();

    // Debug: Log the raw query results
    console.log('🔍 Raw activities query result:', activities);

    // Transform to response format
    const data: ActivityDataPointDto[] = activities.map((activity) => {
      // Handle both camelCase and lowercase field names from SQL
      const totalMinutesStr =
        activity.totalMinutes || activity.totalminutes || '0';
      const totalMinutes = parseInt(totalMinutesStr);
      const hours = Math.round((totalMinutes / 60) * 1000) / 1000; // Round to 3 decimal places

      console.log('🔍 Activity calculation:', {
        date: activity.date,
        totalMinutes: activity.totalMinutes,
        totalminutes: activity.totalminutes,
        totalMinutesStr,
        parsedTotalMinutes: totalMinutes,
        calculatedHours: hours,
      });

      return {
        date: activity.date,
        hours,
      };
    });

    const totalHours = data.reduce((sum, point) => sum + point.hours, 0);
    const dayCount = Math.ceil(
      (dateRange.end.getTime() - dateRange.start.getTime()) /
        (1000 * 60 * 60 * 24),
    );
    const averageDailyHours =
      dayCount > 0 ? Math.round((totalHours / dayCount) * 100) / 100 : 0;

    return {
      data,
      totalHours: Math.round(totalHours * 1000) / 1000, // Round to 3 decimal places for consistency
      averageDailyHours,
    };
  }

  async getEnrolledCourses(userId: string): Promise<EnrolledCourseDto[]> {
    const enrollments = await this.courseEnrollmentRepository
      .createQueryBuilder('ce')
      .leftJoinAndSelect('ce.course', 'course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .where('ce.userId = :userId', { userId })
      .andWhere('ce.enrollmentStatus IN (:...statuses)', {
        statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED],
      })
      .orderBy('ce.enrollmentDate', 'DESC')
      .getMany();

    const result = await Promise.all(
      enrollments.map(async (enrollment) => {
        const modules = enrollment.course.manifest?.modules ?? [];
        const lessonsCount = modules.reduce(
          (sum: number, m: any) => sum + (m.lessons?.length ?? 0),
          0,
        );
        const imageUrl =
          (await this.coursesService.resolveCourseImageUrl(
            enrollment.course.imageUrl,
          )) ?? undefined;
        return {
          courseId: enrollment.course.courseId,
          title: enrollment.course.title || 'Untitled Course',
          imageUrl,
          progressPercentage: enrollment.progressPercentage,
          enrollmentDate: enrollment.enrollmentDate,
          status: enrollment.enrollmentStatus,
          instructorName:
            enrollment.course.instructor?.firstName &&
            enrollment.course.instructor?.lastName
              ? `${enrollment.course.instructor.firstName} ${enrollment.course.instructor.lastName}`
              : enrollment.course.instructor?.email,
          level: enrollment.course.level || undefined,
          duration: enrollment.course.duration || undefined,
          modulesCount: modules.length,
          lessonsCount,
        };
      }),
    );
    return result;
  }

  async getAssignments(
    userId: string,
    filter: AssignmentsFilterDto,
  ): Promise<AssignmentDto[]> {
    // Note: This is a placeholder implementation since Assignment entity relationships
    // are not fully implemented in the current system. This would need to be updated
    // once proper assignment tracking is implemented.

    // For now, return an empty array
    return [];
  }

  private async getTotalLearningHours(userId: string): Promise<number> {
    const result = await this.learnerActivityRepository
      .createQueryBuilder('la')
      .select('SUM(la.durationMinutes)', 'totalMinutes')
      .where('la.userId = :userId', { userId })
      .getRawOne();

    const totalMinutes = parseInt(result?.totalMinutes || '0');
    return Math.round((totalMinutes / 60) * 1000) / 1000; // Convert to hours and round to 3 decimal places
  }

  private calculateProgressPercentage(progressDetails: any): number {
    if (!progressDetails || typeof progressDetails !== 'object') {
      return 0;
    }

    // This is a simplified calculation - would need to be adjusted based on
    // actual progress tracking implementation
    if (progressDetails.completedLessons && progressDetails.totalLessons) {
      return Math.round(
        (progressDetails.completedLessons / progressDetails.totalLessons) * 100,
      );
    }

    return 0;
  }

  private extractProgressDetails(progressDetails: any, manifest: any): any {
    if (!progressDetails || typeof progressDetails !== 'object') {
      return {
        completedLessons: 0,
        totalLessons: 0,
        completedQuizzes: 0,
        totalQuizzes: 0,
        completedAssignments: 0,
        totalAssignments: 0,
        lastCompletedLesson: undefined,
        currentModule: undefined,
        nextLesson: undefined,
      };
    }

    // Extract lesson and module information from manifest if available
    let totalLessons = 0;
    let totalQuizzes = 0;
    let totalAssignments = 0;

    if (manifest && manifest.modules) {
      for (const module of manifest.modules) {
        if (module.lessons) {
          totalLessons += module.lessons.length;
        }
        if (module.quizzes) {
          totalQuizzes += module.quizzes.length;
        }
        if (module.assignments) {
          totalAssignments += module.assignments.length;
        }
      }
    }

    return {
      completedLessons: progressDetails.completedLessons || 0,
      totalLessons: totalLessons || progressDetails.totalLessons || 0,
      completedQuizzes: progressDetails.completedQuizzes || 0,
      totalQuizzes: totalQuizzes || progressDetails.totalQuizzes || 0,
      completedAssignments: progressDetails.completedAssignments || 0,
      totalAssignments:
        totalAssignments || progressDetails.totalAssignments || 0,
      lastCompletedLesson: progressDetails.lastCompletedLesson || undefined,
      currentModule: progressDetails.currentModule || undefined,
      nextLesson: progressDetails.nextLesson || undefined,
    };
  }

  /**
   * Track course time spent for activity hours calculation
   */
  async trackCourseTime(
    userId: string,
    dto: TrackCourseTimeDto,
  ): Promise<{
    courseId: string;
    timeSpent: number;
    totalTimeSpent: number;
  }> {
    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify course exists
    const course = await this.courseRepository.findOne({
      where: { courseId: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Create learner activity record
    const activity = this.learnerActivityRepository.create({
      userId,
      courseId: dto.courseId,
      activityType: ActivityType.COURSE_ACCESS,
      activityDescription: 'Course content viewing',
      durationMinutes: Math.max(1, Math.round(dto.timeSpent / 60)), // Convert seconds to minutes, minimum 1 minute
      metadata: {
        trackingMethod: 'interval',
        timestamp: dto.timestamp,
        timeSpentSeconds: dto.timeSpent,
        durationMinutesExact: dto.timeSpent / 60, // Store exact minutes in metadata
      },
      activityDate: new Date(dto.timestamp),
    });

    const savedActivity = await this.learnerActivityRepository.save(activity);
    console.log('🔍 Saved activity record:', {
      activityId: savedActivity.activityId,
      userId: savedActivity.userId,
      courseId: savedActivity.courseId,
      activityType: savedActivity.activityType,
      durationMinutes: savedActivity.durationMinutes,
      activityDate: savedActivity.activityDate.toISOString(),
    });

    // Update course progress with total time spent
    let courseProgress = await this.courseProgressRepository.findOne({
      where: {
        userId,
        courseId: dto.courseId,
      },
    });

    if (!courseProgress) {
      // Create new course progress record if it doesn't exist
      courseProgress = this.courseProgressRepository.create({
        userId,
        courseId: dto.courseId,
        progressDetails: {
          totalTimeSpent: dto.timeSpent,
          progressPercentage: 0,
        },
        lastAccessed: new Date(dto.timestamp),
      });
    } else {
      // Update existing course progress
      const currentTimeSpent =
        courseProgress.progressDetails?.totalTimeSpent || 0;
      courseProgress.progressDetails = {
        ...courseProgress.progressDetails,
        totalTimeSpent: currentTimeSpent + dto.timeSpent,
      };
      courseProgress.lastAccessed = new Date(dto.timestamp);
    }

    await this.courseProgressRepository.save(courseProgress);

    const totalTimeSpent =
      courseProgress.progressDetails?.totalTimeSpent || dto.timeSpent;

    return {
      courseId: dto.courseId,
      timeSpent: dto.timeSpent,
      totalTimeSpent,
    };
  }
}
