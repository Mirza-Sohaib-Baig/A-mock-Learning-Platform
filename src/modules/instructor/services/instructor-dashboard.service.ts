import { Injectable, Logger, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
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
  InstructorMyLearnerResponseDto,
  AttendanceRateDto,
  AssessmentScoresDto,
  ActivityTrackingDto,
} from '../dto/instructor-dashboard.dto';
import { CourseCoachAssignment } from '../../courses/entities/course-coach-assignment.entity';
import { User } from '../../users/entities/user.entity';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';
import { CoursesService } from '../../courses/services/courses.service';
import { CourseSession, SessionStatus } from '../../courses/entities/course-session.entity';
import { ScheduledCourse } from '../../courses/entities/scheduled-course.entity';
import { ExamInstance, ExamInstanceStatus } from '../../exams/entities/exam-instance.entity';
import { Exam, ExamSubtype } from '../../exams/entities/exam.entity';
import { LearnerActivity } from '../../learner/entities/learner-activity.entity';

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
    @InjectRepository(CourseSession)
    private courseSessionRepository: Repository<CourseSession>,
    @InjectRepository(ScheduledCourse)
    private scheduledCourseRepository: Repository<ScheduledCourse>,
    @InjectRepository(ExamInstance)
    private examInstanceRepository: Repository<ExamInstance>,
    @InjectRepository(Exam)
    private examRepository: Repository<Exam>,
    @InjectRepository(LearnerActivity)
    private learnerActivityRepository: Repository<LearnerActivity>,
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
   * Get My Learner dashboard: KPIs for a specific learner (attendance, assessment scores, active hours).
   * Data is scoped to the learner's active organization(s) and optionally filtered by course and date range.
   */
  async getMyLearnerDashboard(
    instructorUser: any,
    query: {
      userId: string;
      courseId?: string;
      dateRange?: 'last7Days' | 'currentMonth' | 'custom';
      startDate?: string;
      endDate?: string;
    },
  ): Promise<InstructorMyLearnerResponseDto> {
    const instructorId = instructorUser.userId;
    const learnerId = query.userId;

    const { start: rangeStart, end: rangeEnd } = this.resolveDateRange(
      query.dateRange ?? 'currentMonth',
      query.startDate,
      query.endDate,
    );
    const dateRangeStr = {
      start: rangeStart.toISOString().slice(0, 10),
      end: rangeEnd.toISOString().slice(0, 10),
    };

    // Learner's active organization(s): only orgs where learner has status 'active' (or null treated as active)
    const learnerOrgs = await this.userOrganizationRepository.find({
      where: { userId: learnerId },
      select: ['organizationId', 'status'],
    });
    const learnerActiveOrgIds = learnerOrgs
      .filter((uo) => uo.status === 'active' || uo.status == null)
      .map((uo) => uo.organizationId);
    if (learnerActiveOrgIds.length === 0) {
      throw new BadRequestException('Learner has no active organization.');
    }

    // Instructor/coach course IDs (same as getLearners)
    const instructorCourses = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoin('course.instructor', 'instructor')
      .where('instructor.userId = :id', { id: instructorId })
      .select('course.courseId')
      .getMany();
    const coachCourses = await this.coachAssignmentRepository
      .createQueryBuilder('ca')
      .innerJoin('ca.course', 'course')
      .where('ca.coachId = :id', { id: instructorId })
      .select('course.courseId')
      .getMany();
    const allowedCourseIds = [
      ...new Set([
        ...instructorCourses.map((c) => c.courseId),
        ...coachCourses.map((c) => c.courseId),
      ]),
    ];
    if (allowedCourseIds.length === 0) {
      throw new ForbiddenException('You do not have any assigned courses');
    }

    // Enrollments for this learner in allowed courses, scoped to learner's active org
    const enrollments = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoin('enrollment.course', 'course')
      .where('enrollment.userId = :learnerId', { learnerId })
      .andWhere('enrollment.courseId IN (:...allowedCourseIds)', {
        allowedCourseIds,
      })
      .andWhere(
        learnerActiveOrgIds.length > 0
          ? 'course.organizationId IN (:...learnerActiveOrgIds)'
          : '1=1',
        learnerActiveOrgIds.length > 0 ? { learnerActiveOrgIds } : {},
      )
      .select(['enrollment.courseId', 'course.courseId', 'course.title'])
      .getMany();

    const learnerCourseIds = enrollments.map((e) => e.courseId);
    if (learnerCourseIds.length === 0) {
      throw new ForbiddenException(
        'Learner is not enrolled in any of your courses, or learner has no active organization',
      );
    }

    let effectiveCourseIds = learnerCourseIds;
    if (query.courseId) {
      if (!learnerCourseIds.includes(query.courseId)) {
        throw new BadRequestException(
          'Learner is not enrolled in the specified course, or course is not in your assigned courses',
        );
      }
      effectiveCourseIds = [query.courseId];
    }

    const [attendanceRate, assessmentScores, activityTracking] =
      await Promise.all([
        this.getMyLearnerAttendance(learnerId, effectiveCourseIds, rangeStart, rangeEnd),
        this.getMyLearnerAssessmentScores(learnerId, effectiveCourseIds),
        this.getMyLearnerActivityTracking(
          learnerId,
          effectiveCourseIds,
          rangeStart,
          rangeEnd,
          !query.courseId,
        ),
      ]);

    return {
      userId: learnerId,
      dateRange: dateRangeStr,
      courseIdFilter: query.courseId ?? null,
      attendanceRate,
      assessmentScores,
      activityTracking,
    };
  }

  private resolveDateRange(
    dateRange: 'last7Days' | 'currentMonth' | 'custom',
    startDate?: string,
    endDate?: string,
  ): { start: Date; end: Date } {
    const now = new Date();
    if (dateRange === 'custom') {
      if (!startDate || !endDate) {
        throw new BadRequestException(
          'startDate and endDate are required when dateRange=custom',
        );
      }
      return {
        start: new Date(startDate),
        end: new Date(endDate),
      };
    }
    if (dateRange === 'last7Days') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return { start, end: new Date(now) };
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  private async getMyLearnerAttendance(
    learnerId: string,
    courseIds: string[],
    rangeStart: Date,
    rangeEnd: Date,
  ): Promise<AttendanceRateDto> {
    if (courseIds.length === 0) {
      return {
        totalScheduledSessions: 0,
        attendedSessions: 0,
        attendanceRatePercentage: 0,
      };
    }
    const scheduledCourseIds = await this.scheduledCourseRepository
      .createQueryBuilder('sc')
      .where('sc.courseId IN (:...courseIds)', { courseIds })
      .select('sc.scheduledCourseId')
      .getMany()
      .then((rows) => rows.map((r) => r.scheduledCourseId));

    if (scheduledCourseIds.length === 0) {
      return {
        totalScheduledSessions: 0,
        attendedSessions: 0,
        attendanceRatePercentage: 0,
      };
    }

    const totalScheduledSessions = await this.courseSessionRepository.count({
      where: {
        scheduledCourseId: In(scheduledCourseIds),
        status: SessionStatus.COMPLETED,
        sessionDate: Between(rangeStart, rangeEnd),
      },
    });

    const attendedSessions = 0;
    const attendanceRatePercentage =
      totalScheduledSessions > 0
        ? Math.round((attendedSessions / totalScheduledSessions) * 1000) / 10
        : 0;

    return {
      totalScheduledSessions,
      attendedSessions,
      attendanceRatePercentage,
    };
  }

  private async getMyLearnerAssessmentScores(
    learnerId: string,
    courseIds: string[],
  ): Promise<AssessmentScoresDto> {
    const gradedStatuses = [ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED];

    const instances = await this.examInstanceRepository
      .createQueryBuilder('instance')
      .innerJoinAndSelect('instance.exam', 'exam')
      .where('instance.userId = :learnerId', { learnerId })
      .andWhere('exam.courseId IN (:...courseIds)', { courseIds })
      .andWhere('instance.status IN (:...gradedStatuses)', {
        gradedStatuses,
      })
      .andWhere('(instance.percentage IS NOT NULL OR instance.score IS NOT NULL)')
      .getMany();

    const quizScores: number[] = [];
    const assignmentScores: number[] = [];

    for (const inst of instances) {
      const pct = inst.percentage != null ? Number(inst.percentage) : null;
      const score = inst.score != null ? Number(inst.score) : null;
      const value = pct ?? score;
      if (value == null) continue;
      const subtype = inst.exam?.examSubtype;
      if (subtype === ExamSubtype.QUIZ) {
        quizScores.push(value);
      } else if (subtype === ExamSubtype.ASSIGNMENT) {
        assignmentScores.push(value);
      }
    }

    const avg = (arr: number[]) =>
      arr.length === 0 ? null : arr.reduce((a, b) => a + b, 0) / arr.length;
    const averageQuizScore = avg(quizScores);
    const averageAssignmentScore = avg(assignmentScores);

    let classAverageQuizScore: number | null = null;
    let classAverageAssignmentScore: number | null = null;

    const allExamIds = [...new Set(instances.map((i) => i.examId))];
    if (allExamIds.length > 0) {
      const classInstances = await this.examInstanceRepository
        .createQueryBuilder('instance')
        .innerJoinAndSelect('instance.exam', 'exam')
        .where('instance.examId IN (:...allExamIds)', { allExamIds })
        .andWhere('instance.userId != :learnerId', { learnerId })
        .andWhere('instance.status IN (:...gradedStatuses)', {
          gradedStatuses: [ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED],
        })
        .andWhere('(instance.percentage IS NOT NULL OR instance.score IS NOT NULL)')
        .getMany();

      const otherQuiz: number[] = [];
      const otherAssignment: number[] = [];
      for (const inst of classInstances) {
        const pct = inst.percentage != null ? Number(inst.percentage) : null;
        const score = inst.score != null ? Number(inst.score) : null;
        const value = pct ?? score;
        if (value == null) continue;
        const subtype = inst.exam?.examSubtype;
        if (subtype === ExamSubtype.QUIZ) otherQuiz.push(value);
        else if (subtype === ExamSubtype.ASSIGNMENT) otherAssignment.push(value);
      }
      classAverageQuizScore = avg(otherQuiz);
      classAverageAssignmentScore = avg(otherAssignment);
    }

    const compare = (
      individual: number | null,
      classAvg: number | null,
    ): 'above' | 'at' | 'below' | 'no_data' => {
      if (individual == null || classAvg == null) return 'no_data';
      const diff = individual - classAvg;
      if (Math.abs(diff) < 0.5) return 'at';
      return diff > 0 ? 'above' : 'below';
    };

    return {
      averageQuizScore,
      averageAssignmentScore,
      classAverageQuizScore,
      classAverageAssignmentScore,
      quizPerformanceVsClass: compare(averageQuizScore, classAverageQuizScore),
      assignmentPerformanceVsClass: compare(
        averageAssignmentScore,
        classAverageAssignmentScore,
      ),
    };
  }

  private async getMyLearnerActivityTracking(
    learnerId: string,
    courseIds: string[],
    rangeStart: Date,
    rangeEnd: Date,
    includeByCourse: boolean,
  ): Promise<ActivityTrackingDto> {
    const round3 = (n: number) => Math.round(n * 1000) / 1000;

    const activities = await this.learnerActivityRepository
      .createQueryBuilder('la')
      .where('la.userId = :learnerId', { learnerId })
      .andWhere('la.courseId IN (:...courseIds)', { courseIds })
      .andWhere('la.activityDate BETWEEN :rangeStart AND :rangeEnd', {
        rangeStart,
        rangeEnd,
      })
      .select('la.courseId', 'courseId')
      .addSelect('SUM(la.durationMinutes)', 'totalMinutes')
      .groupBy('la.courseId')
      .getRawMany();

    let totalMinutes = 0;
    const byCourse: Array<{ courseId: string; courseTitle: string; hours: number }> = [];
    const courseIdToTitle = new Map<string, string>();

    if (includeByCourse && activities.length > 0) {
      const courses = await this.courseRepository.find({
        where: { courseId: In(courseIds) },
        select: ['courseId', 'title'],
      });
      courses.forEach((c) => courseIdToTitle.set(c.courseId, c.title || 'Untitled Course'));
    }

    for (const row of activities) {
      const mins = Number(row.totalMinutes ?? row.totalminutes ?? 0);
      totalMinutes += mins;
      if (includeByCourse && row.courseId) {
        byCourse.push({
          courseId: row.courseId,
          courseTitle: courseIdToTitle.get(row.courseId) ?? 'Untitled Course',
          hours: round3(mins / 60),
        });
      }
    }

    const activeHours = round3(totalMinutes / 60);

    return {
      activeHours,
      ...(includeByCourse && byCourse.length > 0 ? { byCourse } : {}),
    };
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

