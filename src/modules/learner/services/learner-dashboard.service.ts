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
import { Webinar, WebinarStatus } from '../entities/webinar.entity';
import {
  WebinarRegistration,
  RegistrationStatus,
} from '../entities/webinar-registration.entity';
import {
  LearnerDashboardResponseDto,
  ResumeCourseDtoResponse,
  OverviewStatsDto,
  ActivityHoursResponseDto,
  ActivityDataPointDto,
  EnrolledCourseDto,
  AssignmentDto,
  WebinarDto,
} from '../dto/learner-dashboard-response.dto';
import {
  ActivityHoursFilterDto,
  AssignmentsFilterDto,
  WebinarsFilterDto,
} from '../dto/learner-dashboard-filter.dto';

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
    @InjectRepository(Webinar)
    private readonly webinarRepository: Repository<Webinar>,
    @InjectRepository(WebinarRegistration)
    private readonly webinarRegistrationRepository: Repository<WebinarRegistration>,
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
      webinars,
    ] = await Promise.all([
      this.getResumeCourse(userId),
      this.getOverviewStats(userId),
      this.getActivityHours(userId, {}),
      this.getEnrolledCourses(userId),
      this.getAssignments(userId, {}),
      this.getWebinars(userId, {}),
    ]);

    return {
      resumeCourse,
      overview,
      activityHours,
      enrolledCourses,
      assignments,
      webinars,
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

    // Transform to response format
    const data: ActivityDataPointDto[] = activities.map((activity) => ({
      date: activity.date,
      hours: Math.round((activity.totalMinutes / 60) * 100) / 100, // Round to 2 decimal places
    }));

    const totalHours = data.reduce((sum, point) => sum + point.hours, 0);
    const dayCount = Math.ceil(
      (dateRange.end.getTime() - dateRange.start.getTime()) /
        (1000 * 60 * 60 * 24),
    );
    const averageDailyHours =
      dayCount > 0 ? Math.round((totalHours / dayCount) * 100) / 100 : 0;

    return {
      data,
      totalHours: Math.round(totalHours * 100) / 100,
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

    return enrollments.map((enrollment) => ({
      courseId: enrollment.course.courseId,
      title: enrollment.course.title || 'Untitled Course',
      imageUrl: enrollment.course.imageUrl || undefined,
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
    }));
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

  async getWebinars(
    userId: string,
    filter: WebinarsFilterDto,
  ): Promise<WebinarDto[]> {
    const { status = 'upcoming', daysAhead = 30 } = filter;

    let query = this.webinarRepository
      .createQueryBuilder('w')
      .leftJoinAndSelect('w.instructor', 'instructor')
      .leftJoin('w.registrations', 'wr', 'wr.userId = :userId', { userId });

    const now = new Date();

    switch (status) {
      case 'registered':
        query = query
          .addSelect('wr.registrationStatus', 'registrationStatus')
          .where('wr.userId = :userId', { userId })
          .andWhere('wr.registrationStatus = :regStatus', {
            regStatus: RegistrationStatus.REGISTERED,
          })
          .andWhere('w.scheduledDate > :now', { now });
        break;

      case 'upcoming':
      default:
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + daysAhead);

        query = query
          .addSelect(
            'COALESCE(wr.registrationStatus, NULL)',
            'registrationStatus',
          )
          .where('w.status = :webinarStatus', {
            webinarStatus: WebinarStatus.SCHEDULED,
          })
          .andWhere('w.scheduledDate BETWEEN :now AND :future', {
            now,
            future: futureDate,
          });
        break;
    }

    query = query.orderBy('w.scheduledDate', 'ASC');

    const webinars = await query.getRawAndEntities();

    return webinars.entities.map((webinar, index) => {
      const raw = webinars.raw[index];
      return {
        webinarId: webinar.webinarId,
        title: webinar.title,
        description: webinar.description,
        scheduledDate: webinar.scheduledDate,
        duration: webinar.duration,
        instructorName:
          webinar.instructor?.firstName && webinar.instructor?.lastName
            ? `${webinar.instructor.firstName} ${webinar.instructor.lastName}`
            : webinar.instructor?.email || 'Unknown Instructor',
        meetingLink: webinar.meetingLink,
        imageUrl: webinar.imageUrl,
        availableSlots: webinar.availableSlots,
        registrationStatus: raw.registrationStatus,
      };
    });
  }

  private async getTotalLearningHours(userId: string): Promise<number> {
    const result = await this.learnerActivityRepository
      .createQueryBuilder('la')
      .select('SUM(la.durationMinutes)', 'totalMinutes')
      .where('la.userId = :userId', { userId })
      .getRawOne();

    const totalMinutes = parseInt(result?.totalMinutes || '0');
    return Math.round((totalMinutes / 60) * 100) / 100; // Convert to hours and round to 2 decimal places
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
}
