import { Injectable, Logger, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between, Not, IsNull } from 'typeorm';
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
  QuizItemDto,
  AssignmentItemDto,
} from '../dto/instructor-dashboard.dto';
import { CourseCoachAssignment } from '../../courses/entities/course-coach-assignment.entity';
import { User } from '../../users/entities/user.entity';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';
import { CoursesService } from '../../courses/services/courses.service';
import { CourseSession, SessionStatus } from '../../courses/entities/course-session.entity';
import { ScheduledCourse } from '../../courses/entities/scheduled-course.entity';
import { ExamInstance, ExamInstanceStatus } from '../../exams/entities/exam-instance.entity';
import { Exam, ExamSubtype } from '../../exams/entities/exam.entity';
import { LearnerDashboardService } from '../../learner/services/learner-dashboard.service';
import { ScormQuizAttempt, ScormQuizAttemptStatus } from '../../course-quizzes/entities/scorm-quiz-attempt.entity';
import { AssignmentInstance } from '../../assignments/entities/assignment-instance.entity';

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
    @InjectRepository(ScormQuizAttempt)
    private scormQuizAttemptRepository: Repository<ScormQuizAttempt>,
    @InjectRepository(AssignmentInstance)
    private assignmentInstanceRepository: Repository<AssignmentInstance>,
    private coursesService: CoursesService,
    private learnerDashboardService: LearnerDashboardService,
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

    // All enrollments (enrolled + completed; exclude dropped/suspended) with user, user.roles, and course
    const enrollments = await this.enrollmentRepository.find({
      where: {
        courseId: In(courseIds),
        enrollmentStatus: In([
          EnrollmentStatus.ENROLLED,
          EnrollmentStatus.COMPLETED,
        ]),
      },
      relations: ['user', 'user.roles', 'course'],
    });

    // Only users with learner role (role.name or role.persona = 'learner')
    const isLearner = (u: User | null): boolean =>
      !!u?.roles?.some(
        (r) => r?.name === 'learner' || r?.persona === 'learner',
      );
    let filtered = enrollments.filter((e) => isLearner(e.user));

    // Optional status filter by account status (1=active, 0=inactive)
    if (statusFilter === 'active') {
      filtered = filtered.filter((e) => e.user?.status === 1);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter((e) => e.user?.status === 0);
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
   * Get My Learner: KPIs for a specific learner (attendance, assessment scores, active hours).
   * Data is scoped to the learner's active organization(s) and optionally filtered by course and date range.
   */
  async getMyLearnerDashboard(
    instructorUser: any,
    query: {
      userId: string;
      courseId?: string;
      dateRange?: 'all' | 'last7Days' | 'currentMonth' | 'custom';
      startDate?: string;
      endDate?: string;
    },
  ): Promise<InstructorMyLearnerResponseDto> {
    const learnerId = query.userId;
    this.logger.log(
      `getMyLearnerDashboard called with userId=${JSON.stringify(learnerId)} type=${typeof learnerId}`,
    );

    const { start: rangeStart, end: rangeEnd } = this.resolveDateRange(
      query.dateRange ?? 'currentMonth',
      query.startDate,
      query.endDate,
    );
    const dateRangeStr = {
      start: rangeStart.toISOString().slice(0, 10),
      end: rangeEnd.toISOString().slice(0, 10),
    };

    // Learner's orgs: only "active" status (case-insensitive)
    const learnerOrgs = await this.userOrganizationRepository.find({
      where: { userId: learnerId },
      select: ['organizationId', 'status'],
    });
    const learnerActiveOrgIds = learnerOrgs
      .filter(
        (uo) =>
          uo.status != null &&
          typeof uo.status === 'string' &&
          uo.status.toLowerCase() === 'active',
      )
      .map((uo) => uo.organizationId);
    this.logger.log(
      `Learner orgs: total=${learnerOrgs.length} activeIds=${learnerActiveOrgIds.length} rawStatuses=${JSON.stringify(learnerOrgs.map((u) => u.status))} activeOrgIds=${JSON.stringify(learnerActiveOrgIds)}`,
    );
    if (learnerActiveOrgIds.length === 0) {
      throw new BadRequestException(
        'Learner has no active organization. Only user_org rows with status "Active" are considered.',
      );
    }

    // Learner's enrollments: any course in learner's active org (no instructor/coach filter).
    // Use LOWER(enrollment_status) so 'Enrolled'/'enrolled' and 'Completed'/'completed' both match.
    let enrollments = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoin('enrollment.course', 'course')
      .where('enrollment.userId = :learnerId', { learnerId })
      .andWhere(
        '(course.organizationId IS NULL OR course.organizationId IN (:...learnerActiveOrgIds))',
        { learnerActiveOrgIds },
      )
      .andWhere('LOWER(enrollment.enrollment_status) IN (:...statuses)', {
        statuses: ['enrolled', 'completed'],
      })
      .select(['enrollment.courseId', 'course.courseId', 'course.title'])
      .getMany();

    this.logger.log(
      `Enrollments (with org filter): count=${enrollments.length} courseIds=${JSON.stringify(enrollments.map((e) => e.courseId))}`,
    );

    // If no enrollments under learner's active org, fallback: use all their enrollments (enrolled/completed)
    // so that data is returned when learner has org and enrollments but course org mismatch.
    if (enrollments.length === 0) {
      enrollments = await this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .innerJoin('enrollment.course', 'course')
        .where('enrollment.userId = :learnerId', { learnerId })
        .andWhere('LOWER(enrollment.enrollment_status) IN (:...statuses)', {
          statuses: ['enrolled', 'completed'],
        })
        .select(['enrollment.courseId', 'course.courseId', 'course.title'])
        .getMany();
      this.logger.log(
        `Enrollments (fallback, no org filter): count=${enrollments.length} courseIds=${JSON.stringify(enrollments.map((e) => e.courseId))}`,
      );
    }

    const learnerCourseIds = enrollments.map((e) => e.courseId);
    this.logger.log(
      `Final learnerCourseIds count=${learnerCourseIds.length} ids=${JSON.stringify(learnerCourseIds)}`,
    );
    if (learnerCourseIds.length === 0) {
      throw new ForbiddenException(
        'Learner has no enrollments in courses under their active organization.',
      );
    }

    let effectiveCourseIds = learnerCourseIds;
    if (query.courseId) {
      if (!learnerCourseIds.includes(query.courseId)) {
        throw new BadRequestException(
          'Learner is not enrolled in the specified course.',
        );
      }
      effectiveCourseIds = [query.courseId];
    }

    const [
      attendanceRate,
      assessmentScores,
      activityTracking,
      enrolledCourses,
      assignmentCounts,
    ] = await Promise.all([
      this.getMyLearnerAttendance(learnerId, effectiveCourseIds, rangeStart, rangeEnd),
      this.getMyLearnerAssessmentScores(learnerId, effectiveCourseIds),
      this.getMyLearnerActivityTracking(
        learnerId,
        effectiveCourseIds,
        rangeStart,
        rangeEnd,
        !query.courseId,
      ),
      this.learnerDashboardService.getEnrolledCourses(learnerId),
      this.getMyLearnerAssignmentCounts(learnerId, effectiveCourseIds),
    ]);

    return {
      userId: learnerId,
      dateRange: dateRangeStr,
      courseIdFilter: query.courseId ?? null,
      attendanceRate,
      assessmentScores,
      activityTracking,
      assignmentsPending: assignmentCounts.pending,
      assignmentsSubmitted: assignmentCounts.submitted,
      assignmentsGraded: assignmentCounts.graded,
      enrolledCourses: enrolledCourses ?? [],
    };
  }

  private resolveDateRange(
    dateRange: 'all' | 'last7Days' | 'currentMonth' | 'custom',
    startDate?: string,
    endDate?: string,
  ): { start: Date; end: Date } {
    const now = new Date();
    if (dateRange === 'all') {
      return {
        start: new Date(2000, 0, 1),
        end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999),
      };
    }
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
    _learnerId: string,
    _courseIds: string[],
    _rangeStart: Date,
    _rangeEnd: Date,
  ): Promise<AttendanceRateDto> {
    // For now always return 0 until attendance tracking is implemented
    return {
      totalScheduledSessions: 0,
      attendedSessions: 0,
      attendanceRatePercentage: 0,
    };
  }

  /**
   * Assignment counts for this learner.
   * Pending = assignments that are neither submitted nor graded (not started, or draft/returned).
   * Submitted = instances with status submitted; Graded = instances with status graded.
   */
  private async getMyLearnerAssignmentCounts(
    learnerId: string,
    courseIds: string[],
  ): Promise<{ pending: number; submitted: number; graded: number }> {
    if (courseIds.length === 0) {
      return { pending: 0, submitted: 0, graded: 0 };
    }

    // Total assignments from course manifests (assignments in those courses)
    const courses = await this.courseRepository.find({
      where: { courseId: In(courseIds) },
      select: ['courseId', 'manifest'],
    });
    let totalAssignments = 0;
    for (const course of courses) {
      const manifest = course.manifest;
      if (manifest?.modules) {
        for (const mod of manifest.modules) {
          for (const lesson of mod.lessons || []) {
            for (const file of lesson.files || []) {
              if (file?.type === 'assignment' && file?.path) totalAssignments++;
            }
          }
        }
      }
    }

    // Submitted and graded counts from instances
    const raw = await this.assignmentInstanceRepository
      .createQueryBuilder('ai')
      .select(
        "COUNT(CASE WHEN ai.submission_status = 'submitted' THEN 1 END)",
        'submitted',
      )
      .addSelect(
        "COUNT(CASE WHEN ai.submission_status = 'graded' THEN 1 END)",
        'graded',
      )
      .where('ai.user_id = :learnerId', { learnerId })
      .andWhere('ai.course_id IN (:...courseIds)', { courseIds })
      .getRawOne<{ submitted: string; graded: string }>();

    const submitted = parseInt(raw?.submitted ?? '0', 10) || 0;
    const graded = parseInt(raw?.graded ?? '0', 10) || 0;
    // Pending = jo submitted ya graded nahi hai (not started + draft/returned)
    const pending = Math.max(0, totalAssignments - submitted - graded);

    return { pending, submitted, graded };
  }

  /**
   * Assessment from scorm_quiz_attempts (quizzes) and assignment_instance (assignments).
   * Class averages = other learners in same courses (same courseIds).
   */
  private async getMyLearnerAssessmentScores(
    learnerId: string,
    courseIds: string[],
  ): Promise<AssessmentScoresDto> {
    const toIso = (d: Date | string | null | undefined): string | null =>
      d == null ? null : new Date(d).toISOString();

    // Learner's quizzes: scorm_quiz_attempts, status=completed, score not null
    const learnerQuizAttempts = await this.scormQuizAttemptRepository.find({
      where: {
        userId: learnerId,
        courseId: In(courseIds),
        status: ScormQuizAttemptStatus.COMPLETED,
        score: Not(IsNull()),
      },
      order: { completedAt: 'DESC' },
    });
    // timeSpentHours from scorm_quiz_attempts.timeSpent (minutes) → hours; null → 0.0
    const toHours = (minutes: number | null | undefined): number =>
      minutes != null ? Math.round((Number(minutes) / 60) * 1000) / 1000 : 0.0;
    const allQuizItems: QuizItemDto[] = learnerQuizAttempts.map((a) => ({
      score: Number(a.score),
      completedAt: toIso(a.completedAt),
      lastAccessed: toIso(a.completedAt ?? a.updatedAt),
      timeSpentHours: toHours(a.timeSpent),
      lessonSlug: a.lessonSlug ?? null,
      courseId: a.courseId,
    }));

    // Learner's assignments: assignment_instance, submitted/graded, score not null
    const learnerAssignments = await this.assignmentInstanceRepository.find({
      where: {
        userId: learnerId,
        courseId: In(courseIds),
        submissionStatus: In(['submitted', 'graded']),
        score: Not(IsNull()),
      },
      order: { updatedAt: 'DESC' },
    });
    const allAssignmentItems: AssignmentItemDto[] = learnerAssignments.map(
      (a) => ({
        score: Number(a.score),
        completedAt: toIso(a.updatedAt ?? a.timestamp ?? a.createdAt),
        lastAccessed: toIso(a.updatedAt),
        timeSpentHours: 0.0,
        lessonSlug: a.assignmentPath ?? null,
        courseId: a.courseId,
      }),
    );

    const avgFromItems = (items: { score: number }[]) =>
      items.length === 0
        ? null
        : items.reduce((a, b) => a + b.score, 0) / items.length;
    const averageQuizScore = avgFromItems(allQuizItems);
    const averageAssignmentScore = avgFromItems(allAssignmentItems);

    // Class = other users in same courses: same tables, userId != learnerId
    const otherQuizAttempts = await this.scormQuizAttemptRepository.find({
      where: {
        courseId: In(courseIds),
        userId: Not(learnerId),
        status: ScormQuizAttemptStatus.COMPLETED,
        score: Not(IsNull()),
      },
    });
    const otherAssignmentInstances = await this.assignmentInstanceRepository.find(
      {
        where: {
          courseId: In(courseIds),
          userId: Not(learnerId),
          submissionStatus: In(['submitted', 'graded']),
          score: Not(IsNull()),
        },
      },
    );
    const classAverageQuizScore = avgFromItems(
      otherQuizAttempts.map((a) => ({ score: Number(a.score) })),
    );
    const classAverageAssignmentScore = avgFromItems(
      otherAssignmentInstances.map((a) => ({ score: Number(a.score) })),
    );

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
      quizzes: allQuizItems,
      assignments: allAssignmentItems,
    };
  }

  /**
   * Activity hours from course_progress_unified only: total_time_spent (seconds) → hours.
   * Total = sum of all totalTimeSpent / 3600; per course = each course's totalTimeSpent / 3600.
   */
  private async getMyLearnerActivityTracking(
    learnerId: string,
    courseIds: string[],
    _rangeStart: Date,
    _rangeEnd: Date,
    includeByCourse: boolean,
  ): Promise<ActivityTrackingDto> {
    const round3 = (n: number) => Math.round(n * 1000) / 1000;

    if (courseIds.length === 0) {
      return {
        activeHours: 0,
        ...(includeByCourse ? { byCourse: [] } : {}),
      };
    }

    const progresses = await this.unifiedProgressRepository.find({
      where: {
        userId: learnerId,
        courseId: In(courseIds),
      },
      select: ['courseId', 'totalTimeSpent'],
    });

    let totalSeconds = 0;
    const byCourse: Array<{ courseId: string; courseTitle: string; hours: number }> = [];
    for (const p of progresses) {
      const sec = Number(p.totalTimeSpent ?? 0);
      totalSeconds += sec;
      if (includeByCourse && p.courseId) {
        byCourse.push({
          courseId: p.courseId,
          courseTitle: '',
          hours: round3(sec / 3600),
        });
      }
    }

    if (includeByCourse && byCourse.length > 0) {
      const courses = await this.courseRepository.find({
        where: { courseId: In(courseIds) },
        select: ['courseId', 'title'],
      });
      const courseIdToTitle = new Map(courses.map((c) => [c.courseId, c.title || 'Untitled Course']));
      byCourse.forEach((b) => { b.courseTitle = courseIdToTitle.get(b.courseId) ?? 'Untitled Course'; });
    }

    const activeHours = round3(totalSeconds / 3600);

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

