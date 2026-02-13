import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { CourseEnrollment, EnrollmentStatus } from '../../courses/entities/course-enrollment.entity';
import { UnifiedCourseProgress, UnifiedCompletionStatus } from '../../scorm-progress/entities/unified-course-progress.entity';
import { Event, HostRole } from '../../events/entities/event.entity';
import {
  InstructorDashboardResponseDto,
  TotalStudentsTaughtDto,
  TotalAssignedCoursesDto,
  AssignedEventsDto,
  AssignedEventDto,
  ActiveLearnersDto,
  AssignedCourseDto,
  InstructorLearnerItemDto,
  InstructorLearnersResponseDto,
} from '../dto/instructor-dashboard.dto';
import { CourseCoachAssignment } from '../../courses/entities/course-coach-assignment.entity';
import { User } from '../../users/entities/user.entity';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';
import { CoursesService } from '../../courses/services/courses.service';

@Injectable()
export class InstructorDashboardService {
  private readonly logger = new Logger(InstructorDashboardService.name);

  constructor(
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(CourseEnrollment)
    private enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(CourseCoachAssignment)
    private coachAssignmentRepository: Repository<CourseCoachAssignment>,
    @InjectRepository(UnifiedCourseProgress)
    private unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    @InjectRepository(Event)
    private eventRepository: Repository<Event>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserOrganization)
    private userOrganizationRepository: Repository<UserOrganization>,
    private coursesService: CoursesService,
  ) {}

  /**
   * Get instructor dashboard data
   */
  async getDashboardData(
    user: any,
  ): Promise<InstructorDashboardResponseDto> {
    try {
      const instructorId = user.userId;
      
      // Directly user_org table se organizations nikal lo
      const userOrgs = await this.userOrganizationRepository.find({
        where: { userId: instructorId },
        select: ['organizationId'],
      });
      const organizationIds = userOrgs.map((uo) => uo.organizationId);

      if (organizationIds.length === 0) {
        this.logger.warn(
          `Instructor ${instructorId} has no organization access`,
        );
        return this.getEmptyDashboard();
      }

      // Get all metrics in parallel
      const [totalStudentsTaught, totalAssignedCourses, activeLearners, assignedEvents] =
        await Promise.all([
          this.getTotalStudentsTaught(instructorId, organizationIds),
          this.getTotalAssignedCourses(instructorId, organizationIds),
          this.getActiveLearners(instructorId, organizationIds),
          this.getAssignedEvents(instructorId, organizationIds),
        ]);

      return {
        totalStudentsTaught,
        totalAssignedCourses,
        activeLearners,
        assignedEvents,
      };
    } catch (error) {
      this.logger.error('Error in getDashboardData:', error);
      return this.getEmptyDashboard();
    }
  }

  /**
   * Get total students taught (unique learners who completed courses assigned to instructor)
   */
  private async getTotalStudentsTaught(
    instructorId: string,
    organizationIds: string[],
  ): Promise<TotalStudentsTaughtDto> {
    try {
      // Get all courses assigned to this instructor
      const assignedCourses = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
        .where('instructor.userId = :instructorId', { instructorId })
        .andWhere('course.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select('course.courseId')
        .getMany();

      if (assignedCourses.length === 0) {
        return { total: 0 };
      }

      const courseIds = assignedCourses.map((c) => c.courseId);

      // Count unique learners who completed these courses
      // Using both CourseEnrollment and UnifiedCourseProgress for completeness
      const [completedEnrollments, completedProgress] = await Promise.all([
        // Count from CourseEnrollment
        this.enrollmentRepository
          .createQueryBuilder('enrollment')
          .where('enrollment.courseId IN (:...courseIds)', { courseIds })
          .andWhere('enrollment.enrollmentStatus = :status', {
            status: EnrollmentStatus.COMPLETED,
          })
          .select('DISTINCT enrollment.userId', 'userId')
          .getRawMany(),
        // Count from UnifiedCourseProgress
        this.unifiedProgressRepository
          .createQueryBuilder('progress')
          .where('progress.courseId IN (:...courseIds)', { courseIds })
          .andWhere('progress.overallCompletionStatus = :status', {
            status: UnifiedCompletionStatus.COMPLETED,
          })
          .select('DISTINCT progress.userId', 'userId')
          .getRawMany(),
      ]);

      // Combine and get unique user IDs
      const allUserIds = new Set<string>();
      completedEnrollments.forEach((e) => {
        const userId = e.userId || e.enrollment_userId;
        if (userId) allUserIds.add(userId);
      });
      completedProgress.forEach((p) => {
        const userId = p.userId || p.progress_userId;
        if (userId) allUserIds.add(userId);
      });

      return {
        total: allUserIds.size,
      };
    } catch (error) {
      this.logger.error('Error in getTotalStudentsTaught:', error);
      return { total: 0 };
    }
  }

  /**
   * Get total assigned courses with details
   */
  private async getTotalAssignedCourses(
    instructorId: string,
    organizationIds: string[],
  ): Promise<TotalAssignedCoursesDto> {
    try {
      const courses = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
        .where('instructor.userId = :instructorId', { instructorId })
        .andWhere('course.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select([
          'course.courseId',
          'course.title',
          'course.description',
          'course.duration',
          'course.imageUrl',
          'course.manifest',
        ])
        .getMany();

      const coursesDto: AssignedCourseDto[] = await Promise.all(
        courses.map(async (course) => {
          const modules = course.manifest?.modules ?? [];
          const lessonsCount = modules.reduce(
            (sum: number, m: any) => sum + (m.lessons?.length ?? 0),
            0,
          );
          const imageUrl =
            (await this.coursesService.resolveCourseImageUrl(course.imageUrl)) ??
            null;
          return {
            courseId: course.courseId,
            title: course.title || null,
            description: course.description || null,
            duration: course.duration ?? null,
            imageUrl,
            modulesCount: modules.length,
            lessonsCount,
          };
        }),
      );

      return {
        total: courses.length,
        courses: coursesDto,
      };
    } catch (error) {
      this.logger.error('Error in getTotalAssignedCourses:', error);
      return {
        total: 0,
        courses: [],
      };
    }
  }

  /**
   * Get active learners (students currently enrolled and active in instructor's courses)
   */
  private async getActiveLearners(
    instructorId: string,
    organizationIds: string[],
  ): Promise<ActiveLearnersDto> {
    try {
      // Get all courses assigned to this instructor
      const assignedCourses = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.instructor', 'instructor')
        .where('instructor.userId = :instructorId', { instructorId })
        .andWhere('course.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select('course.courseId')
        .getMany();

      if (assignedCourses.length === 0) {
        return { total: 0 };
      }

      const courseIds = assignedCourses.map((c) => c.courseId);

      // Calculate date 30 days ago for active check
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Get unique active learners enrolled in instructor's courses
      // Active = enrolled (not dropped/suspended) AND lastActive within last 30 days
      const activeLearners = await this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .innerJoin('enrollment.user', 'user')
        .where('enrollment.courseId IN (:...courseIds)', { courseIds })
        .andWhere('enrollment.enrollmentStatus IN (:...statuses)', {
          statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED],
        })
        .andWhere('user.lastActive >= :date', { date: thirtyDaysAgo })
        .select('DISTINCT enrollment.userId')
        .getRawMany();

      return {
        total: activeLearners.length,
      };
    } catch (error) {
      this.logger.error('Error in getActiveLearners:', error);
      return { total: 0 };
    }
  }

  /**
   * Get assigned events
   */
  private async getAssignedEvents(
    instructorId: string,
    organizationIds: string[],
  ): Promise<AssignedEventsDto> {
    try {
      const events = await this.eventRepository
        .createQueryBuilder('event')
        .where('event.hostId = :instructorId', { instructorId })
        .andWhere('event.hostRole = :hostRole', {
          hostRole: HostRole.INSTRUCTOR,
        })
        .andWhere('event.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .orderBy('event.startTime', 'DESC')
        .getMany();

      const eventsDto: AssignedEventDto[] = events.map((event) => ({
        id: event.id,
        title: event.title,
        description: event.description || null,
        type: event.type,
        startTime: event.startTime,
        endTime: event.endTime,
        status: event.status,
        format: event.format,
        visibility: event.visibility,
        meetingLink: event.meetingLink || null,
        imageUrl: event.imageUrl || null,
      }));

      return {
        total: events.length,
        events: eventsDto,
      };
    } catch (error) {
      this.logger.error('Error in getAssignedEvents:', error);
      return {
        total: 0,
        events: [],
      };
    }
  }

  /**
   * Get all learners for instructor/coach (courses where user is instructor or coach).
   * Returns Name, Email, enrolled courses, lastActive, status (active/inactive).
   */
  async getLearners(
    user: any,
    statusFilter: 'active' | 'inactive' | 'all' = 'all',
  ): Promise<InstructorLearnersResponseDto> {
    const instructorOrCoachId = user.userId;

    const userOrgs = await this.userOrganizationRepository.find({
      where: { userId: instructorOrCoachId },
      select: ['organizationId'],
    });
    const organizationIds = userOrgs.map((uo) => uo.organizationId);
    if (organizationIds.length === 0) {
      return { learners: [] };
    }

    // Course IDs where user is instructor
    const instructorCourses = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoin('course.instructor', 'instructor')
      .where('instructor.userId = :id', { id: instructorOrCoachId })
      .andWhere('course.organizationId IN (:...organizationIds)', {
        organizationIds,
      })
      .select('course.courseId')
      .getMany();

    // Course IDs where user is coach
    const coachCourses = await this.coachAssignmentRepository
      .createQueryBuilder('ca')
      .innerJoin('ca.course', 'course')
      .where('ca.coachId = :id', { id: instructorOrCoachId })
      .andWhere('course.organizationId IN (:...organizationIds)', {
        organizationIds,
      })
      .select('course.courseId')
      .getMany();

    const courseIds = [
      ...new Set([
        ...instructorCourses.map((c) => c.courseId),
        ...coachCourses.map((c) => c.courseId),
      ]),
    ];
    if (courseIds.length === 0) {
      return { learners: [] };
    }

    // All enrollments (enrolled + completed; exclude dropped/suspended) with user and course
    const enrollments = await this.enrollmentRepository.find({
      where: {
        courseId: In(courseIds),
        enrollmentStatus: In([
          EnrollmentStatus.ENROLLED,
          EnrollmentStatus.COMPLETED,
        ]),
      },
      relations: ['user', 'course'],
    });

    // Optional status filter by account status (1=active, 0=inactive)
    let filtered = enrollments;
    if (statusFilter === 'active') {
      filtered = enrollments.filter((e) => e.user?.status === 1);
    } else if (statusFilter === 'inactive') {
      filtered = enrollments.filter((e) => e.user?.status === 0);
    }

    // Group by userId: collect course titles per learner
    const byUser = new Map<
      string,
      { user: User; courseTitles: Set<string> }
    >();
    for (const e of filtered) {
      if (!e.user) continue;
      const uid = e.user.userId;
      if (!byUser.has(uid)) {
        byUser.set(uid, { user: e.user, courseTitles: new Set() });
      }
      const entry = byUser.get(uid)!;
      if (e.course?.title) entry.courseTitles.add(e.course.title);
    }

    const learners: InstructorLearnerItemDto[] = Array.from(byUser.entries()).map(
      ([userId, { user: u, courseTitles }]) => ({
        userId,
        name: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || '—',
        email: u.email ?? '',
        enrolledCourses: Array.from(courseTitles).sort(),
        lastActive: u.lastActive ?? null,
        status: u.status === 1 ? 'active' : 'inactive',
      }),
    );

    return { learners };
  }

  /**
   * Get empty dashboard response
   */
  private getEmptyDashboard(): InstructorDashboardResponseDto {
    return {
      totalStudentsTaught: { total: 0 },
      totalAssignedCourses: {
        total: 0,
        courses: [],
      },
      activeLearners: { total: 0 },
      assignedEvents: {
        total: 0,
        events: [],
      },
    };
  }
}

