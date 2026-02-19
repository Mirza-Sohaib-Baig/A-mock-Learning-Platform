import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { CourseEnrollment, EnrollmentStatus } from '../../courses/entities/course-enrollment.entity';
import { UnifiedCourseProgress, UnifiedCompletionStatus } from '../../scorm-progress/entities/unified-course-progress.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { Role } from '../../roles/entities/role.entity';
import {
  SuperadminDashboardResponseDto,
  TotalCustomersDto,
  TotalUsersDto,
  TotalEnrolledCoursesDto,
  EnrolledCourseDto,
  CoursePopularityVisualizationDto,
  CoursePopularityDataDto,
  SuperadminDashboardQueryDto,
  OrganizationListItemDto,
  InstructorStatisticsDto,
  InstructorStatisticsListDto,
} from '../dto/superadmin-dashboard.dto';

@Injectable()
export class SuperadminDashboardService {
  private readonly logger = new Logger(SuperadminDashboardService.name);

  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(CourseEnrollment)
    private enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(UnifiedCourseProgress)
    private unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    @InjectRepository(UserOrganization)
    private userOrganizationRepository: Repository<UserOrganization>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
  ) {}

  /**
   * Get superadmin dashboard data
   * @param query - Query parameters including optional organizationId filter
   * @returns Dashboard data with all statistics
   */
  async getDashboardData(
    query?: SuperadminDashboardQueryDto,
  ): Promise<SuperadminDashboardResponseDto> {
    try {
      const organizationId = query?.organizationId;

      // Get all statistics in parallel
      const [totalCustomers, totalUsers, totalEnrolledCourses, coursePopularity, instructorStatistics] =
        await Promise.all([
          this.getTotalCustomers(organizationId),
          this.getTotalUsers(organizationId),
          this.getTotalEnrolledCourses(organizationId),
          query?.includeVisualization
            ? this.getCoursePopularityVisualization(query)
            : Promise.resolve({
                courses: [],
                filterPeriod: undefined,
              }),
          this.getInstructorStatistics(organizationId),
        ]);

      return {
        totalCustomers,
        totalUsers,
        totalEnrolledCourses,
        coursePopularityVisualization: coursePopularity,
        instructorStatistics,
      };
    } catch (error) {
      this.logger.error('Error in getDashboardData:', error);
      throw error;
    }
  }

  /**
   * Get total customers (organizations) statistics
   */
  private async getTotalCustomers(
    organizationId?: string,
  ): Promise<TotalCustomersDto> {
    try {
      let query = this.organizationRepository.createQueryBuilder('organization');

      if (organizationId) {
        query = query.where('organization.organizationId = :organizationId', {
          organizationId,
        });
      }

      const total = await query.getCount();

      // Count active organizations
      let activeQuery = this.organizationRepository
        .createQueryBuilder('organization')
        .where("organization.status = 'active'");

      if (organizationId) {
        activeQuery = activeQuery.andWhere(
          'organization.organizationId = :organizationId',
          { organizationId },
        );
      }

      const active = await activeQuery.getCount();

      // Count inactive organizations
      let inactiveQuery = this.organizationRepository
        .createQueryBuilder('organization')
        .where("organization.status != 'active' OR organization.status IS NULL");

      if (organizationId) {
        inactiveQuery = inactiveQuery.andWhere(
          'organization.organizationId = :organizationId',
          { organizationId },
        );
      }

      const inactive = await inactiveQuery.getCount();

      return {
        total,
        active,
        inactive,
      };
    } catch (error) {
      this.logger.error('Error in getTotalCustomers:', error);
      return {
        total: 0,
        active: 0,
        inactive: 0,
      };
    }
  }

  /**
   * Get total users statistics
   */
  private async getTotalUsers(organizationId?: string): Promise<TotalUsersDto> {
    try {
      let query = this.userRepository.createQueryBuilder('user');

      if (organizationId) {
        query = query
          .innerJoin('user.userOrganizations', 'userOrg')
          .where('userOrg.organizationId = :organizationId', { organizationId });
      }

      const total = await query.getCount();

      // Count active users (status = 1)
      let activeQuery = this.userRepository
        .createQueryBuilder('user')
        .where('user.status = :status', { status: 1 });

      if (organizationId) {
        activeQuery = activeQuery
          .innerJoin('user.userOrganizations', 'userOrg')
          .andWhere('userOrg.organizationId = :organizationId', {
            organizationId,
          });
      }

      const active = await activeQuery.getCount();

      // Count inactive users (status != 1)
      let inactiveQuery = this.userRepository
        .createQueryBuilder('user')
        .where('user.status != :status OR user.status IS NULL', { status: 1 });

      if (organizationId) {
        inactiveQuery = inactiveQuery
          .innerJoin('user.userOrganizations', 'userOrg')
          .andWhere('userOrg.organizationId = :organizationId', {
            organizationId,
          });
      }

      const inactive = await inactiveQuery.getCount();

      return {
        total,
        active,
        inactive,
      };
    } catch (error) {
      this.logger.error('Error in getTotalUsers:', error);
      return {
        total: 0,
        active: 0,
        inactive: 0,
      };
    }
  }

  /**
   * Get total enrolled courses statistics
   * Returns top 5 courses with most learners enrolled (includes courses with 0 enrollments)
   */
  private async getTotalEnrolledCourses(
    organizationId?: string,
  ): Promise<TotalEnrolledCoursesDto> {
    try {
      // Get total enrollments count (only enrolled status, excluding completed and suspended)
      let totalQuery = this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .where('enrollment.enrollmentStatus = :enrolledStatus', {
          enrolledStatus: EnrollmentStatus.ENROLLED,
        });

      if (organizationId) {
        totalQuery = totalQuery.andWhere('course.organizationId = :organizationId', {
          organizationId,
        });
      }

      const totalEnrollments = await totalQuery.getCount();

      // Get all courses first, then count learners (users with learner role) for each
      // This ensures courses with 0 enrollments are also included
      // Only count enrolled status (exclude completed and suspended)
      const learnersCountExpression =
        'COUNT(DISTINCT CASE WHEN (role.name = :learnerRoleName OR role.persona = :learnerPersona) AND enrollment.enrollmentStatus = :enrolledStatus THEN user.userId END)';

      let coursesQuery = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.organization', 'organization')
        .leftJoin('course.enrollments', 'enrollment')
        .leftJoin('enrollment.user', 'user')
        .leftJoin('user.roles', 'role')
        .select('course.courseId', 'courseId')
        .addSelect('course.title', 'title')
        .addSelect('course.organizationId', 'organizationId')
        .addSelect('organization.name', 'organizationName')
        .addSelect(learnersCountExpression, 'learnersCount')
        .groupBy('course.courseId')
        .addGroupBy('course.title')
        .addGroupBy('course.organizationId')
        .addGroupBy('organization.name')
        .addOrderBy('5', 'DESC') // Order by 5th column (learnersCount)
        .limit(5)
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .setParameter('enrolledStatus', EnrollmentStatus.ENROLLED);

      if (organizationId) {
        coursesQuery = coursesQuery.where(
          'course.organizationId = :organizationId',
          { organizationId },
        );
      }

      const topCoursesRaw = await coursesQuery.getRawMany();

      const topCourses: EnrolledCourseDto[] = topCoursesRaw.map((course) => ({
        courseId: course.courseId,
        title: course.title || 'Untitled Course',
        learnersCount: parseInt(course.learnersCount) || 0,
        organizationId: course.organizationId || null,
        organizationName: course.organizationName || null,
      }));

      return {
        totalEnrollments,
        topCourses,
      };
    } catch (error) {
      this.logger.error('Error in getTotalEnrolledCourses:', error);
      return {
        totalEnrollments: 0,
        topCourses: [],
      };
    }
  }

  /**
   * Get course popularity visualization data
   * Returns top 5 courses with most learners enrolled (includes courses with 0 enrollments)
   */
  private async getCoursePopularityVisualization(
    query?: SuperadminDashboardQueryDto,
  ): Promise<CoursePopularityVisualizationDto> {
    try {
      // Start from courses table to include all courses, even with 0 enrollments
      // Build date filter condition for the CASE statement
      let dateFilterCondition = '1=1'; // Default: no date filter
      let filterPeriod: string | undefined = 'All time';
      let hasDateFilter = false;

      if (query?.month) {
        const [year, month] = query.month.split('-');
        dateFilterCondition = `(enrollment.enrollmentDate >= :startDate AND enrollment.enrollmentDate <= :endDate)`;
        filterPeriod = `Month: ${query.month}`;
        hasDateFilter = true;
      } else if (query?.year) {
        dateFilterCondition = `(enrollment.enrollmentDate >= :startDate AND enrollment.enrollmentDate <= :endDate)`;
        filterPeriod = `Year: ${query.year}`;
        hasDateFilter = true;
      } else if (query?.startDate && query?.endDate) {
        dateFilterCondition = `(enrollment.enrollmentDate >= :startDate AND enrollment.enrollmentDate <= :endDate)`;
        filterPeriod = `${query.startDate} to ${query.endDate}`;
        hasDateFilter = true;
      }

      const learnersEnrolledExpression = `COUNT(DISTINCT CASE WHEN (role.name = :learnerRoleName OR role.persona = :learnerPersona) AND enrollment.enrollmentStatus != :suspendedStatus AND ${dateFilterCondition} THEN user.userId END)`;
      const learnersCompletedExpression = `COUNT(DISTINCT CASE WHEN (role.name = :learnerRoleName OR role.persona = :learnerPersona) AND enrollment.enrollmentStatus = :completedStatus THEN user.userId END)`;

      let coursesQuery = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.organization', 'organization')
        .leftJoin('course.enrollments', 'enrollment')
        .leftJoin('enrollment.user', 'user')
        .leftJoin('user.roles', 'role')
        .select('course.courseId', 'courseId')
        .addSelect('course.title', 'courseName')
        .addSelect('course.organizationId', 'organizationId')
        .addSelect('organization.name', 'organizationName')
        .addSelect(learnersEnrolledExpression, 'learnersEnrolled')
        .addSelect(learnersCompletedExpression, 'learnersCompleted')
        .groupBy('course.courseId')
        .addGroupBy('course.title')
        .addGroupBy('course.organizationId')
        .addGroupBy('organization.name')
        .addOrderBy('5', 'DESC') // Order by 5th column (learnersEnrolled)
        .limit(5)
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .setParameter('suspendedStatus', 'suspended')
        .setParameter('completedStatus', EnrollmentStatus.COMPLETED);

      // Apply organization filter
      if (query?.organizationId) {
        coursesQuery = coursesQuery.where(
          'course.organizationId = :organizationId',
          { organizationId: query.organizationId },
        );
      }

      // Set date parameters if date filter is applied
      if (hasDateFilter) {
        if (query?.month) {
          const [year, month] = query.month.split('-');
          const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
          const endDate = new Date(parseInt(year), parseInt(month), 0);
          coursesQuery = coursesQuery
            .setParameter('startDate', startDate)
            .setParameter('endDate', endDate);
        } else if (query?.year) {
          const startDate = new Date(parseInt(query.year), 0, 1);
          const endDate = new Date(parseInt(query.year), 11, 31);
          coursesQuery = coursesQuery
            .setParameter('startDate', startDate)
            .setParameter('endDate', endDate);
        } else if (query?.startDate && query?.endDate) {
          coursesQuery = coursesQuery
            .setParameter('startDate', new Date(query.startDate))
            .setParameter('endDate', new Date(query.endDate));
        }
      }

      const results = await coursesQuery.getRawMany();

      const courses: CoursePopularityDataDto[] = results.map((result) => ({
        courseId: result.courseId,
        courseName: result.courseName || 'Unknown Course',
        learnersEnrolled: parseInt(result.learnersEnrolled) || 0,
        learnersCompleted: parseInt(result.learnersCompleted) || 0,
        organizationId: result.organizationId || null,
        organizationName: result.organizationName || null,
      }));

      return {
        courses,
        filterPeriod,
      };
    } catch (error) {
      this.logger.error('Error in getCoursePopularityVisualization:', error);
      return {
        courses: [],
        filterPeriod: 'Error retrieving data',
      };
    }
  }

  /**
   * Get instructor statistics with names
   * Returns statistics for all instructors (or filtered by organizationId)
   */
  private async getInstructorStatistics(
    organizationId?: string,
  ): Promise<InstructorStatisticsListDto> {
    try {
      // Get all instructors (users with instructor role)
      let instructorsQuery = this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.roles', 'role')
        .where('(role.name = :instructorRoleName OR role.persona = :instructorPersona)')
        .setParameter('instructorRoleName', 'instructor')
        .setParameter('instructorPersona', 'instructor');

      // Filter by organization if provided
      if (organizationId) {
        instructorsQuery = instructorsQuery
          .innerJoin('user.userOrganizations', 'userOrg')
          .andWhere('userOrg.organizationId = :organizationId', {
            organizationId,
          });
      }

      const instructors = await instructorsQuery
        .select(['user.userId', 'user.firstName', 'user.lastName'])
        .distinct(true)
        .getMany();

      if (instructors.length === 0) {
        return {
          instructors: [],
          total: 0,
        };
      }

      // Get statistics for each instructor
      const instructorStatsPromises = instructors.map(async (instructor) => {
        const instructorId = instructor.userId;
        const instructorName = `${instructor.firstName || ''} ${instructor.lastName || ''}`.trim() || 'Unknown Instructor';

        // Get organization IDs for this instructor from user_org table
        const userOrgs = await this.userOrganizationRepository.find({
          where: { userId: instructorId },
          select: ['organizationId'],
        });
        const instructorOrgIds = userOrgs.map((uo) => uo.organizationId);

        // Filter by organizationId if provided
        const orgIds = organizationId
          ? instructorOrgIds.filter((id) => id === organizationId)
          : instructorOrgIds;

        // Get organization name
        let organizationName: string | null = null;
        if (organizationId) {
          // If filtered by organizationId, get that organization's name
          const org = await this.organizationRepository.findOne({
            where: { organizationId },
            select: ['name'],
          });
          organizationName = org?.name || null;
        } else if (orgIds.length > 0) {
          // If no filter, get first organization name from user_org
          const firstOrg = await this.organizationRepository.findOne({
            where: { organizationId: orgIds[0] },
            select: ['name'],
          });
          organizationName = firstOrg?.name || null;
        }

        // Get all courses assigned to this instructor
        let assignedCoursesQuery = this.courseRepository
          .createQueryBuilder('course')
          .leftJoin('course.instructor', 'instructor')
          .where('instructor.userId = :instructorId', { instructorId });

        // Filter by organizationIds if available
        if (orgIds.length > 0) {
          assignedCoursesQuery = assignedCoursesQuery.andWhere(
            'course.organizationId IN (:...orgIds)',
            { orgIds },
          );
        }

        const assignedCourses = await assignedCoursesQuery
          .select('course.courseId')
          .getMany();

        const courseIds = assignedCourses.map((c) => c.courseId);

        // Calculate totalStudentsTaught
        let totalStudentsTaught = 0;
        if (courseIds.length > 0) {
          const [completedEnrollments, completedProgress] = await Promise.all([
            this.enrollmentRepository
              .createQueryBuilder('enrollment')
              .where('enrollment.courseId IN (:...courseIds)', { courseIds })
              .andWhere('enrollment.enrollmentStatus = :status', {
                status: EnrollmentStatus.COMPLETED,
              })
              .select('DISTINCT enrollment.userId', 'userId')
              .getRawMany(),
            this.unifiedProgressRepository
              .createQueryBuilder('progress')
              .where('progress.courseId IN (:...courseIds)', { courseIds })
              .andWhere('progress.overallCompletionStatus = :status', {
                status: UnifiedCompletionStatus.COMPLETED,
              })
              .select('DISTINCT progress.userId', 'userId')
              .getRawMany(),
          ]);

          const allUserIds = new Set<string>();
          completedEnrollments.forEach((e) => {
            const userId = e.userId || e.enrollment_userId;
            if (userId) allUserIds.add(userId);
          });
          completedProgress.forEach((p) => {
            const userId = p.userId || p.progress_userId;
            if (userId) allUserIds.add(userId);
          });
          totalStudentsTaught = allUserIds.size;
        }

        // Calculate totalAssignedCourses
        const totalAssignedCourses = assignedCourses.length;

        // Calculate activeLearners
        let activeLearners = 0;
        if (courseIds.length > 0) {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

          const activeLearnersRaw = await this.enrollmentRepository
            .createQueryBuilder('enrollment')
            .innerJoin('enrollment.user', 'user')
            .where('enrollment.courseId IN (:...courseIds)', { courseIds })
            .andWhere('enrollment.enrollmentStatus IN (:...statuses)', {
              statuses: [EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED],
            })
            .andWhere('user.lastActive >= :date', { date: thirtyDaysAgo })
            .select('DISTINCT enrollment.userId')
            .getRawMany();

          activeLearners = activeLearnersRaw.length;
        }

        return {
          instructorId,
          instructorName,
          organizationName,
          totalStudentsTaught,
          totalAssignedCourses,
          activeLearners,
        };
      });

      const instructorStats = await Promise.all(instructorStatsPromises);

      return {
        instructors: instructorStats,
        total: instructorStats.length,
      };
    } catch (error) {
      this.logger.error('Error in getInstructorStatistics:', error);
      return {
        instructors: [],
        total: 0,
      };
    }
  }

  /**
   * Get all organizations list for dropdown
   */
  async getOrganizationsList(): Promise<OrganizationListItemDto[]> {
    try {
      const organizations = await this.organizationRepository.find({
        select: ['organizationId', 'name', 'status'],
        order: { name: 'ASC' },
      });

      return organizations.map((org) => ({
        organizationId: org.organizationId,
        name: org.name,
        status: org.status || 'unknown',
      }));
    } catch (error) {
      this.logger.error('Error in getOrganizationsList:', error);
      return [];
    }
  }
}

