import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Exam } from '../../exams/entities/exam.entity';
import { Resource } from '../../resources/entities/resource.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { ExamInstance } from '../../exams/entities/exam-instance.entity';
import { CourseQuizAttempt } from '../../course-quizzes/entities/course-quiz-attempt.entity';
import { UnifiedCourseProgress } from '../../scorm-progress/entities/unified-course-progress.entity';
import { Case, CaseStatus } from '../../case-management/entities/case.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { Role } from '../../roles/entities/role.entity';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import {
  UserStatsDto,
  CourseStatsDto,
  ExamStatsDto,
  ResourceStatsDto,
  SystemStatsDto,
  RecentActivityDto,
  AdminAnalyticsQueryDto,
  KeyMetricsDto,
  CoursePopularityResponseDto,
  RecentCoursesResponseDto,
  PopularCoursesResponseDto,
  AdminDashboardV2ResponseDto,
  CoursePopularityFilterDto,
} from '../dto/admin-dashboard.dto';
import {
  AdminDashboardV3ResponseDto,
  TotalLearnersDto,
  TotalCoursesDto,
  TotalEnrolledCoursesDto,
  EnrolledCourseRankDto,
  TotalInstructorsDto,
  TotalCoachDto,
  TotalCaseDto,
  AdminDashboardV3QueryDto,
  OrganizationListItemDto,
} from '../dto/admin-dashboard-v3.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(Exam)
    private examRepository: Repository<Exam>,
    @InjectRepository(Resource)
    private resourceRepository: Repository<Resource>,
    @InjectRepository(CourseEnrollment)
    private enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(ExamInstance)
    private examInstanceRepository: Repository<ExamInstance>,
    @InjectRepository(CourseQuizAttempt)
    private quizAttemptRepository: Repository<CourseQuizAttempt>,
    @InjectRepository(UnifiedCourseProgress)
    private unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    @InjectRepository(Case)
    private caseRepository: Repository<Case>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
  ) {}

  async getUserStats(): Promise<UserStatsDto> {
    try {
      console.log('🔍 Getting user stats...');
      const totalUsers = await this.userRepository.count();
      console.log('📊 Total users found:', totalUsers);

      // Active users (logged in within last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const activeUsers = await this.userRepository
        .createQueryBuilder('user')
        .where('user.lastActive >= :date', { date: thirtyDaysAgo })
        .getCount();
      console.log('📊 Active users found:', activeUsers);

      // New users this month
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const newUsersThisMonth = await this.userRepository
        .createQueryBuilder('user')
        .where('user.dateCreated >= :date', { date: startOfMonth })
        .getCount();

      // Users by role
      const usersByRole = await this.userRepository
        .createQueryBuilder('user')
        .leftJoin('user.roles', 'role')
        .select('role.name', 'roleName')
        .addSelect('COUNT(*)', 'count')
        .groupBy('role.name')
        .getRawMany();

      const usersByRoleMap = usersByRole.reduce((acc, item) => {
        acc[item.roleName || 'No Role'] = parseInt(item.count);
        return acc;
      }, {});

      // Users by status
      const usersByStatus = await this.userRepository
        .createQueryBuilder('user')
        .select('user.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('user.status')
        .getRawMany();

      const usersByStatusMap = usersByStatus.reduce((acc, item) => {
        acc[item.status.toString()] = parseInt(item.count);
        return acc;
      }, {});

      return {
        totalUsers,
        activeUsers,
        newUsersThisMonth,
        usersByRole: usersByRoleMap,
        usersByStatus: usersByStatusMap,
      };
    } catch (error) {
      console.error('❌ Error in getUserStats:', error);
      console.error('❌ Error details:', error.message);
      console.error('❌ Error stack:', error.stack);
      // Return default values if there's an error
      return {
        totalUsers: 0,
        activeUsers: 0,
        newUsersThisMonth: 0,
        usersByRole: {},
        usersByStatus: {},
      };
    }
  }

  async getCourseStats(): Promise<CourseStatsDto> {
    try {
      console.log('🔍 Getting course stats...');
      const totalCourses = await this.courseRepository.count();
      console.log('📊 Total courses found:', totalCourses);

      // Since Course entity doesn't have a status field, we'll set published/draft to 0 for now
      const publishedCourses = 0; // TODO: Add status field to Course entity
      const draftCourses = 0; // TODO: Add status field to Course entity

      // Courses by level
      const coursesByLevel = await this.courseRepository
        .createQueryBuilder('course')
        .select('course.level', 'level')
        .addSelect('COUNT(*)', 'count')
        .groupBy('course.level')
        .getRawMany();
      console.log('📊 Courses by level:', coursesByLevel);

      const coursesByLevelMap = coursesByLevel.reduce((acc, item) => {
        acc[item.level || 'Unknown'] = parseInt(item.count);
        return acc;
      }, {});

      // Courses by language
      const coursesByLanguage = await this.courseRepository
        .createQueryBuilder('course')
        .select('course.language', 'language')
        .addSelect('COUNT(*)', 'count')
        .groupBy('course.language')
        .getRawMany();
      console.log('📊 Courses by language:', coursesByLanguage);

      const coursesByLanguageMap = coursesByLanguage.reduce((acc, item) => {
        acc[item.language || 'Unknown'] = parseInt(item.count);
        return acc;
      }, {});

      // Courses by delivery mode
      const coursesByDeliveryMode = await this.courseRepository
        .createQueryBuilder('course')
        .select('course.deliveryMode', 'deliveryMode')
        .addSelect('COUNT(*)', 'count')
        .groupBy('course.deliveryMode')
        .getRawMany();
      console.log('📊 Courses by delivery mode:', coursesByDeliveryMode);

      const coursesByDeliveryModeMap = coursesByDeliveryMode.reduce(
        (acc, item) => {
          acc[item.deliveryMode || 'Unknown'] = parseInt(item.count);
          return acc;
        },
        {},
      );

      // Enrollment statistics
      const totalEnrollments = await this.enrollmentRepository.count();
      console.log('📊 Total enrollments found:', totalEnrollments);
      const averageEnrollmentsPerCourse =
        totalCourses > 0 ? totalEnrollments / totalCourses : 0;

      // Popular courses (top 5 by enrollment count)
      const popularCourses = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .leftJoinAndSelect('course.enrollments', 'enrollments')
        .orderBy('course.dateCreated', 'DESC') // Order by creation date first
        .getMany();

      // Sort by enrollment count and take top 5
      const sortedPopularCourses = popularCourses
        .sort(
          (a, b) => (b.enrollments?.length || 0) - (a.enrollments?.length || 0),
        )
        .slice(0, 5);

      console.log(
        '📊 Popular courses with relationships:',
        sortedPopularCourses,
      );
      console.log(
        '📊 First popular course:',
        sortedPopularCourses[0]
          ? {
              title: sortedPopularCourses[0].title,
              instructorName: sortedPopularCourses[0].instructor
                ? `${sortedPopularCourses[0].instructor.firstName} ${sortedPopularCourses[0].instructor.lastName}`
                : 'No instructor',
              enrollmentCount: sortedPopularCourses[0].enrollments?.length || 0,
            }
          : 'No courses found',
      );

      return {
        totalCourses,
        publishedCourses,
        draftCourses,
        coursesByLevel: coursesByLevelMap,
        coursesByLanguage: coursesByLanguageMap,
        coursesByDeliveryMode: coursesByDeliveryModeMap,
        totalEnrollments,
        averageEnrollmentsPerCourse:
          Math.round(averageEnrollmentsPerCourse * 100) / 100,
        popularCourses: sortedPopularCourses.map((course) => ({
          courseId: course.courseId,
          title: course.title || 'Untitled Course',
          instructorName: course.instructor
            ? `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim()
            : 'Unknown Instructor',
          enrollmentCount: course.enrollments ? course.enrollments.length : 0,
          createdAt: course.dateCreated || new Date(),
        })),
      };
    } catch (error) {
      console.error('❌ Error in getCourseStats:', error);
      console.error('❌ Error details:', error.message);
      console.error('❌ Error stack:', error.stack);
      return {
        totalCourses: 0,
        publishedCourses: 0,
        draftCourses: 0,
        coursesByLevel: {},
        coursesByLanguage: {},
        coursesByDeliveryMode: {},
        totalEnrollments: 0,
        averageEnrollmentsPerCourse: 0,
        popularCourses: [],
      };
    }
  }

  async getExamStats(): Promise<ExamStatsDto> {
    try {
      const totalExams = await this.examRepository.count();

      const publishedExams = await this.examRepository
        .createQueryBuilder('exam')
        .where('exam.status = :status', { status: 'published' })
        .getCount();

      const draftExams = await this.examRepository
        .createQueryBuilder('exam')
        .where('exam.status = :status', { status: 'draft' })
        .getCount();

      // Exams by type
      const examsByType = await this.examRepository
        .createQueryBuilder('exam')
        .select('exam.examType', 'examType')
        .addSelect('COUNT(*)', 'count')
        .groupBy('exam.examType')
        .getRawMany();

      const examsByTypeMap = examsByType.reduce((acc, item) => {
        acc[item.examType] = parseInt(item.count);
        return acc;
      }, {});

      // Exam attempts and scores
      const totalAttempts = await this.examInstanceRepository.count();

      const examScores = await this.examInstanceRepository
        .createQueryBuilder('instance')
        .select('AVG(instance.score)', 'averageScore')
        .addSelect('COUNT(*)', 'totalAttempts')
        .where('instance.status = :status', { status: 'submitted' })
        .getRawOne();

      const averageScore = examScores?.averageScore
        ? parseFloat(examScores.averageScore)
        : 0;

      // Pass rate (assuming 70% is passing)
      const passedAttempts = await this.examInstanceRepository
        .createQueryBuilder('instance')
        .where('instance.status = :status', { status: 'submitted' })
        .andWhere('instance.score >= :passingScore', { passingScore: 70 })
        .getCount();

      const passRate =
        totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0;

      return {
        totalExams,
        publishedExams,
        draftExams,
        examsByType: examsByTypeMap,
        totalAttempts,
        averageScore: Math.round(averageScore * 100) / 100,
        passRate: Math.round(passRate * 100) / 100,
      };
    } catch (error) {
      console.error('Error in getExamStats:', error);
      return {
        totalExams: 0,
        publishedExams: 0,
        draftExams: 0,
        examsByType: {},
        totalAttempts: 0,
        averageScore: 0,
        passRate: 0,
      };
    }
  }

  async getResourceStats(): Promise<ResourceStatsDto> {
    try {
      const totalResources = await this.resourceRepository.count();

      // Resources by type
      const resourcesByType = await this.resourceRepository
        .createQueryBuilder('resource')
        .select('resource.type', 'type')
        .addSelect('COUNT(*)', 'count')
        .groupBy('resource.type')
        .getRawMany();

      const resourcesByTypeMap = resourcesByType.reduce((acc, item) => {
        acc[item.type] = parseInt(item.count);
        return acc;
      }, {});

      // Note: Assuming download tracking exists in resource entity
      // You may need to adjust this based on your actual resource structure
      const totalDownloads = await this.resourceRepository
        .createQueryBuilder('resource')
        .select('SUM(resource.downloadCount)', 'totalDownloads')
        .getRawOne();

      // Top resources by downloads
      const topResources = await this.resourceRepository
        .createQueryBuilder('resource')
        .select([
          'resource.resourceId',
          'resource.title',
          'resource.downloadCount',
        ])
        .orderBy('resource.downloadCount', 'DESC')
        .limit(5)
        .getMany();

      return {
        totalResources,
        resourcesByType: resourcesByTypeMap,
        totalDownloads: totalDownloads?.totalDownloads || 0,
        topResources: topResources.map((resource) => ({
          resourceId: resource.resourceId,
          title: resource.title,
          downloadCount: resource.downloadCount || 0,
        })),
      };
    } catch (error) {
      console.error('Error in getResourceStats:', error);
      return {
        totalResources: 0,
        resourcesByType: {},
        totalDownloads: 0,
        topResources: [],
      };
    }
  }

  async getSystemStats(): Promise<SystemStatsDto> {
    // These would typically come from system monitoring
    // For now, we'll provide placeholder values
    return {
      totalStorageUsed: 0, // Would need file system analysis
      activeSessions: 0, // Would need session tracking
      systemUptime: 0, // Would need system uptime tracking
      lastBackupDate: new Date(), // Would need backup tracking
      databaseSize: 0, // Would need database size query
    };
  }

  async getRecentActivity(): Promise<RecentActivityDto> {
    try {
      // Recent user registrations (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const recentRegistrations = await this.userRepository
        .createQueryBuilder('user')
        .select([
          'user.userId',
          'user.firstName',
          'user.lastName',
          'user.email',
          'user.dateCreated',
        ])
        .where('user.dateCreated >= :date', { date: sevenDaysAgo })
        .orderBy('user.dateCreated', 'DESC')
        .limit(5)
        .getMany();

      // Recent course creations (last 7 days)
      const recentCourseCreations = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .leftJoinAndSelect('course.enrollments', 'enrollments')
        .where('course.dateCreated >= :date', { date: sevenDaysAgo })
        .orderBy('course.dateCreated', 'DESC')
        .limit(5)
        .getMany();

      console.log(
        '📊 Recent course creations with relationships:',
        recentCourseCreations,
      );
      console.log(
        '📊 First course instructor:',
        recentCourseCreations[0]?.instructor,
      );
      console.log(
        '📊 First course instructor details:',
        recentCourseCreations[0]
          ? {
              instructorExists: !!recentCourseCreations[0].instructor,
              instructorFirstName:
                recentCourseCreations[0].instructor?.firstName,
              instructorLastName: recentCourseCreations[0].instructor?.lastName,
              instructorEmail: recentCourseCreations[0].instructor?.email,
            }
          : 'No courses found',
      );

      // Recent exam completions (last 7 days)
      const recentExamCompletions = await this.examInstanceRepository
        .createQueryBuilder('instance')
        .leftJoin('instance.exam', 'exam')
        .leftJoin('instance.user', 'user')
        .select(['instance.examId', 'instance.score', 'instance.submittedAt'])
        .addSelect(['exam.title'])
        .addSelect(['user.firstName', 'user.lastName'])
        .where('instance.submittedAt >= :date', { date: sevenDaysAgo })
        .andWhere('instance.status = :status', { status: 'submitted' })
        .orderBy('instance.submittedAt', 'DESC')
        .limit(5)
        .getMany();

      return {
        recentRegistrations: recentRegistrations.map((user) => ({
          userId: user.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          createdAt: user.dateCreated,
        })),
        recentCourseCreations: recentCourseCreations.map((course) => ({
          courseId: course.courseId,
          title: course.title || 'Untitled Course',
          instructorName: course.instructor
            ? `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim()
            : 'Unknown Instructor',
          createdAt: course.dateCreated || new Date(),
          learnerCount: course.enrollments ? course.enrollments.length : 0,
          status: 'Active', // Default status since Course entity doesn't have status field
        })),
        recentExamCompletions: recentExamCompletions.map((instance) => ({
          examId: instance.examId,
          examTitle: instance.exam?.title || 'Unknown Exam',
          userName:
            `${instance.user?.firstName || ''} ${instance.user?.lastName || ''}`.trim(),
          score: instance.score || 0,
          completedAt: instance.submittedAt || new Date(),
        })),
      };
    } catch (error) {
      console.error('Error in getRecentActivity:', error);
      return {
        recentRegistrations: [],
        recentCourseCreations: [],
        recentExamCompletions: [],
      };
    }
  }

  // Additional analytics methods for detailed views
  async getUserAnalytics(query: AdminAnalyticsQueryDto) {
    // Implementation for detailed user analytics
    // This would include user growth trends, engagement metrics, etc.
    return {
      userGrowthTrend: [],
      engagementMetrics: {},
      retentionRates: {},
    };
  }

  async getCourseAnalytics(query: AdminAnalyticsQueryDto) {
    // Implementation for detailed course analytics
    // This would include enrollment trends, completion rates, etc.
    return {
      enrollmentTrends: [],
      completionRates: {},
      popularCourses: [],
    };
  }

  async getExamAnalytics(query: AdminAnalyticsQueryDto) {
    // Implementation for detailed exam analytics
    // This would include performance trends, question analysis, etc.
    return {
      performanceTrends: [],
      questionAnalysis: {},
      difficultyMetrics: {},
    };
  }

  // New methods for User Story 1365 - Admin Dashboard V2
  async getDashboardDataV2(user?: any): Promise<AdminDashboardV2ResponseDto> {
    try {
      const [keyMetrics, recentCourses, popularCourses] = await Promise.all([
        this.getKeyMetrics(user),
        this.getRecentCourses(user),
        this.getPopularCourses(user),
      ]);

      return {
        keyMetrics,
        recentCourses,
        popularCourses,
      };
    } catch (error) {
      console.error('Error in getDashboardDataV2:', error);
      throw error;
    }
  }

  async getKeyMetrics(user?: any): Promise<KeyMetricsDto> {
    try {
      // Total users - filtered by organization for non-superadmin users
      let totalUsers = 0;
      if (user && !TenantFilterUtils.isSuperadmin(user)) {
        // Organization admin - count users in their organization(s)
        const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);

        if (organizationIds.length > 0) {
          const userCount = await this.userRepository
            .createQueryBuilder('user')
            .innerJoin('user.userOrganizations', 'userOrg')
            .where('userOrg.organizationId IN (:...organizationIds)', {
              organizationIds,
            })
            .getCount();
          totalUsers = userCount;
        }
      } else {
        // Superadmin or no user - count all users
        totalUsers = await this.userRepository.count();
      }

      // Total courses - filtered by organization for non-superadmin users
      let totalCourses = 0;
      if (user && !TenantFilterUtils.isSuperadmin(user)) {
        // Organization admin - count courses in their organization(s)
        const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);

        if (organizationIds.length > 0) {
          const courseQuery =
            this.courseRepository.createQueryBuilder('course');
          TenantFilterUtils.getOrganizationQueryBuilderConditions(
            courseQuery,
            user,
            'course.organizationId',
          );
          totalCourses = await courseQuery.getCount();
        }
      } else {
        // Superadmin or no user - count all courses
        totalCourses = await this.courseRepository.count();
      }

      // Top completion category (course with highest completion rate)
      const topCompletionCategory = await this.getTopCompletionCategory(user);

      // Most enrolled course
      const mostEnrolledCourse = await this.getMostEnrolledCourse(user);

      // Top completed course
      const topCompletedCourse = await this.getTopCompletedCourse(user);

      return {
        totalUsers,
        totalCourses,
        topCompletionCategory,
        mostEnrolledCourse,
        topCompletedCourse,
      };
    } catch (error) {
      console.error('Error in getKeyMetrics:', error);
      return {
        totalUsers: 0,
        totalCourses: 0,
        topCompletionCategory: {
          courseName: 'No data available',
          completionPercentage: 0,
        },
        mostEnrolledCourse: {
          courseName: 'No data available',
          enrollmentCount: 0,
        },
        topCompletedCourse: {
          courseName: 'No data available',
          completedUsers: 0,
          totalEnrolledUsers: 0,
          completionRatio: 0,
        },
      };
    }
  }

  private async getTopCompletionCategory(user?: any): Promise<{
    courseName: string;
    completionPercentage: number;
  }> {
    try {
      // Get course completion data from unified progress
      let query = this.unifiedProgressRepository
        .createQueryBuilder('progress')
        .leftJoin('progress.course', 'course')
        .select('course.title', 'courseName')
        .addSelect('AVG(progress.overallProgressPercentage)', 'avgCompletion')
        .addSelect('COUNT(*)', 'totalEnrollments')
        .where('progress.overallCompletionStatus = :status', {
          status: 'completed',
        });

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const completionData = await query
        .groupBy('course.courseId, course.title')
        .having('COUNT(*) > 0')
        .orderBy('AVG(progress.overallProgressPercentage)', 'DESC')
        .limit(1)
        .getRawOne();

      if (completionData) {
        return {
          courseName: completionData.courseName || 'Unknown Course',
          completionPercentage:
            Math.round(parseFloat(completionData.avgCompletion) * 100) / 100,
        };
      }

      // Fallback: get course with most completed enrollments
      const fallbackData = await this.unifiedProgressRepository
        .createQueryBuilder('progress')
        .leftJoin('progress.course', 'course')
        .select('course.title', 'courseName')
        .addSelect('COUNT(*)', 'completedCount')
        .where('progress.overallCompletionStatus = :status', {
          status: 'completed',
        })
        .groupBy('course.courseId, course.title')
        .orderBy('COUNT(*)', 'DESC')
        .limit(1)
        .getRawOne();

      if (fallbackData) {
        return {
          courseName: fallbackData.courseName || 'Unknown Course',
          completionPercentage: 100, // Since we're only counting completed courses
        };
      }

      return {
        courseName: 'No completed courses',
        completionPercentage: 0,
      };
    } catch (error) {
      console.error('Error in getTopCompletionCategory:', error);
      return {
        courseName: 'Error retrieving data',
        completionPercentage: 0,
      };
    }
  }

  private async getMostEnrolledCourse(user?: any): Promise<{
    courseName: string;
    enrollmentCount: number;
  }> {
    try {
      let query = this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .select('course.title', 'courseName')
        .addSelect('COUNT(*)', 'enrollmentCount');

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const enrollmentData = await query
        .groupBy('course.courseId, course.title')
        .orderBy('COUNT(*)', 'DESC')
        .limit(1)
        .getRawOne();

      if (enrollmentData) {
        return {
          courseName: enrollmentData.courseName || 'Unknown Course',
          enrollmentCount: parseInt(enrollmentData.enrollmentCount),
        };
      }

      return {
        courseName: 'No enrollments found',
        enrollmentCount: 0,
      };
    } catch (error) {
      console.error('Error in getMostEnrolledCourse:', error);
      return {
        courseName: 'Error retrieving data',
        enrollmentCount: 0,
      };
    }
  }

  private async getTopCompletedCourse(user?: any): Promise<{
    courseName: string;
    completedUsers: number;
    totalEnrolledUsers: number;
    completionRatio: number;
  }> {
    try {
      // Get course completion data by joining enrollments with progress
      let query = this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .leftJoin(
          'course_progress_unified',
          'progress',
          'progress.course_id = enrollment.course_id AND progress.user_id = enrollment.user_id',
        )
        .select('course.title', 'courseName')
        .addSelect('COUNT(enrollment.enrollment_id)', 'totalEnrolledUsers')
        .addSelect(
          'COUNT(CASE WHEN progress.overall_completion_status = :completedStatus THEN 1 END)',
          'completedUsers',
        )
        .where('enrollment.enrollment_status != :suspendedStatus', {
          suspendedStatus: 'suspended',
        });

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const completionData = await query
        .groupBy('course.courseId, course.title')
        .having('COUNT(enrollment.enrollment_id) > 0')
        .orderBy(
          'COUNT(CASE WHEN progress.overall_completion_status = :completedStatus THEN 1 END)',
          'DESC',
        )
        .setParameter('completedStatus', 'completed')
        .limit(1)
        .getRawOne();

      if (completionData) {
        const totalEnrolled = parseInt(completionData.totalEnrolledUsers) || 0;
        const completed = parseInt(completionData.completedUsers) || 0;
        const completionRatio =
          totalEnrolled > 0 ? (completed / totalEnrolled) * 100 : 0;

        return {
          courseName: completionData.courseName || 'Unknown Course',
          completedUsers: completed,
          totalEnrolledUsers: totalEnrolled,
          completionRatio: Math.round(completionRatio * 100) / 100, // Round to 2 decimal places
        };
      }

      return {
        courseName: 'No completed courses found',
        completedUsers: 0,
        totalEnrolledUsers: 0,
        completionRatio: 0,
      };
    } catch (error) {
      console.error('Error in getTopCompletedCourse:', error);
      return {
        courseName: 'Error retrieving data',
        completedUsers: 0,
        totalEnrolledUsers: 0,
        completionRatio: 0,
      };
    }
  }

  async getCoursePopularity(
    filter?: CoursePopularityFilterDto,
    user?: any,
  ): Promise<CoursePopularityResponseDto> {
    try {
      let query = this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .select('course.title', 'courseName')
        .addSelect('COUNT(*)', 'learnersEnrolled')
        .groupBy('course.courseId, course.title')
        .orderBy('COUNT(*)', 'DESC');

      // Apply date filters
      if (
        filter &&
        (filter.month || filter.year || (filter.startDate && filter.endDate))
      ) {
        if (filter.month) {
          const [year, month] = filter.month.split('-');
          const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
          const endDate = new Date(parseInt(year), parseInt(month), 0);
          query = query
            .where('enrollment.enrollmentDate >= :startDate', { startDate })
            .andWhere('enrollment.enrollmentDate <= :endDate', { endDate });
        } else if (filter.year) {
          const startDate = new Date(parseInt(filter.year), 0, 1);
          const endDate = new Date(parseInt(filter.year), 11, 31);
          query = query
            .where('enrollment.enrollmentDate >= :startDate', { startDate })
            .andWhere('enrollment.enrollmentDate <= :endDate', { endDate });
        } else if (filter.startDate && filter.endDate) {
          query = query
            .where('enrollment.enrollmentDate >= :startDate', {
              startDate: new Date(filter.startDate),
            })
            .andWhere('enrollment.enrollmentDate <= :endDate', {
              endDate: new Date(filter.endDate),
            });
        }
      }

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const results = await query.getRawMany();

      const courses = results.map((result) => ({
        courseName: result.courseName || 'Unknown Course',
        learnersEnrolled: parseInt(result.learnersEnrolled),
      }));

      let filterPeriod = 'All time';
      if (filter) {
        if (filter.month) {
          filterPeriod = `Month: ${filter.month}`;
        } else if (filter.year) {
          filterPeriod = `Year: ${filter.year}`;
        } else if (filter.startDate && filter.endDate) {
          filterPeriod = `${filter.startDate} to ${filter.endDate}`;
        }
      }

      return {
        courses,
        filterPeriod,
      };
    } catch (error) {
      console.error('Error in getCoursePopularity:', error);
      return {
        courses: [],
        filterPeriod: 'Error retrieving data',
      };
    }
  }

  async getRecentCourses(user?: any): Promise<RecentCoursesResponseDto> {
    try {
      let query = this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.enrollments', 'enrollments')
        .leftJoin('course.instructor', 'instructor')
        .select(['course.courseId', 'course.title', 'course.dateCreated'])
        .addSelect('COUNT(enrollments.enrollmentId)', 'enrolledLearners');

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const recentCourses = await query
        .groupBy('course.courseId, course.title, course.dateCreated')
        .orderBy('course.dateCreated', 'DESC')
        .limit(10)
        .getRawMany();

      const courses = recentCourses.map((course) => ({
        courseName: course.course_title || 'Untitled Course',
        enrolledLearners: parseInt(course.enrolledLearners),
        createdAt: course.course_dateCreated || new Date(),
        status: 'Active', // Default status since Course entity doesn't have status field
      }));

      return { courses };
    } catch (error) {
      console.error('Error in getRecentCourses:', error);
      return { courses: [] };
    }
  }

  async getPopularCourses(user?: any): Promise<PopularCoursesResponseDto> {
    try {
      let query = this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .select(['course.courseId', 'course.title'])
        .addSelect('COUNT(*)', 'learnersEnrolled');

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          query,
          user,
          'course.organizationId',
        );
      }

      const popularCourses = await query
        .groupBy('course.courseId, course.title')
        .orderBy('COUNT(*)', 'DESC')
        .limit(5)
        .getRawMany();

      const courses = popularCourses.map((course) => ({
        courseId: course.course_courseId,
        courseName: course.course_title || 'Unknown Course',
        learnersEnrolled: parseInt(course.learnersEnrolled),
      }));

      return { courses };
    } catch (error) {
      console.error('Error in getPopularCourses:', error);
      return { courses: [] };
    }
  }

  /**
   * Get admin dashboard V3 data
   * Returns statistics for the admin's organization
   */
  async getDashboardDataV3(
    user: any,
    query?: AdminDashboardV3QueryDto,
  ): Promise<AdminDashboardV3ResponseDto> {
    try {
      // Get organization ID - use query param if provided, otherwise use user's organization
      let organizationId = query?.organizationId;
      
      if (!organizationId) {
        const userOrgIds = TenantFilterUtils.getUserOrganizationIds(user);
        if (userOrgIds.length > 0) {
          organizationId = userOrgIds[0]; // Use first organization
        }
      }

      if (!organizationId) {
        throw new Error('No organization found for user');
      }

      // Get all statistics in parallel
      const [
        totalLearners,
        totalCourses,
        totalEnrolledCourses,
        totalInstructors,
        totalCoach,
        totalCase,
      ] = await Promise.all([
        this.getTotalLearners(organizationId),
        this.getTotalCourses(organizationId),
        this.getTotalEnrolledCourses(organizationId),
        this.getTotalInstructors(organizationId),
        this.getTotalCoach(organizationId),
        this.getTotalCase(organizationId),
      ]);

      return {
        totalLearners,
        totalCourses,
        totalEnrolledCourses,
        totalInstructors,
        totalCoach,
        totalCase,
      };
    } catch (error) {
      this.logger.error('Error in getDashboardDataV3:', error);
      throw error;
    }
  }

  /**
   * Get total learners statistics
   */
  private async getTotalLearners(
    organizationId: string,
  ): Promise<TotalLearnersDto> {
    try {
      // Get all learners in the organization (users with learner role)
      // Count distinct users to avoid counting users multiple times if they have multiple roles
      const totalResult = await this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('userOrg.status = :activeStatus', { activeStatus: 'active' })
        .andWhere('(role.name = :learnerRoleName OR role.persona = :learnerPersona)')
        .select('COUNT(DISTINCT user.userId)', 'count')
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .getRawOne();

      const total = parseInt(totalResult?.count || '0', 10);

      // Active learners (created in last 30 days from today, inclusive)
      // User requirement: If today is 3rd Feb 2026, 2nd Jan = NOT count, 3rd Jan = COUNT
      // Calculation: 3rd Feb - 3rd Jan = 31 days difference
      // To include 3rd Jan when today is 3rd Feb, we need to go back 31 days
      // We interpret "30 days" as "30 days inclusive" = 31 days total (from 30 days ago to today, both inclusive)
      const today = new Date();
      today.setHours(23, 59, 59, 999); // Set to end of today to include today's users
      
      // Calculate 30 days ago, then go back one more day to include the boundary day
      // Example: If today is 3rd Feb, subtracting 30 days gives 4th Jan
      // Then subtracting 1 more day gives 3rd Jan (which should be included)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 1); // Go back one more day to include the boundary day
      thirtyDaysAgo.setHours(0, 0, 0, 0); // Set to start of that day

      const activeResult = await this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('userOrg.status = :activeStatus', { activeStatus: 'active' })
        .andWhere('(role.name = :learnerRoleName OR role.persona = :learnerPersona)')
        .andWhere('user.dateCreated >= :thirtyDaysAgo', { thirtyDaysAgo })
        .andWhere('user.dateCreated <= :today', { today })
        .select('COUNT(DISTINCT user.userId)', 'count')
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .getRawOne();

      const active = parseInt(activeResult?.count || '0', 10);

      // Inactive learners (status != 1, i.e., status is inactive)
      const inactiveResult = await this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('userOrg.status = :activeStatus', { activeStatus: 'active' })
        .andWhere('(role.name = :learnerRoleName OR role.persona = :learnerPersona)')
        .andWhere('user.status != :activeUserStatus', { activeUserStatus: 1 })
        .select('COUNT(DISTINCT user.userId)', 'count')
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .getRawOne();

      const inactive = parseInt(inactiveResult?.count || '0', 10);

      return {
        total,
        active,
        inactive,
      };
    } catch (error) {
      this.logger.error('Error in getTotalLearners:', error);
      return {
        total: 0,
        active: 0,
        inactive: 0,
      };
    }
  }

  /**
   * Get total courses statistics
   */
  private async getTotalCourses(organizationId: string): Promise<TotalCoursesDto> {
    try {
      const total = await this.courseRepository
        .createQueryBuilder('course')
        .where('course.organizationId = :organizationId', { organizationId })
        .getCount();

      return {
        total,
      };
    } catch (error) {
      this.logger.error('Error in getTotalCourses:', error);
      return {
        total: 0,
      };
    }
  }

  /**
   * Get total enrolled courses statistics with top 5 ranked courses
   */
  private async getTotalEnrolledCourses(
    organizationId: string,
  ): Promise<TotalEnrolledCoursesDto> {
    try {
      // Get total enrollments count
      const totalEnrollments = await this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .leftJoin('enrollment.course', 'course')
        .where('course.organizationId = :organizationId', { organizationId })
        .getCount();

      // Get top 5 courses with most learners enrolled (similar to superadmin)
      // Get all courses first, then count learners (users with learner role) for each
      // This ensures courses with 0 enrollments are also included
      const learnersCountExpression =
        'COUNT(DISTINCT CASE WHEN (role.name = :learnerRoleName OR role.persona = :learnerPersona) AND enrollment.enrollmentStatus != :suspendedStatus THEN user.userId END)';

      const topCoursesRaw = await this.courseRepository
        .createQueryBuilder('course')
        .leftJoin('course.organization', 'organization')
        .leftJoin('course.enrollments', 'enrollment')
        .leftJoin('enrollment.user', 'user')
        .leftJoin('user.roles', 'role')
        .select('course.courseId', 'courseId')
        .addSelect('course.title', 'title')
        .addSelect(learnersCountExpression, 'learnersEnrolled')
        .where('course.organizationId = :organizationId', { organizationId })
        .groupBy('course.courseId')
        .addGroupBy('course.title')
        .addOrderBy(learnersCountExpression, 'DESC')
        .limit(5)
        .setParameter('learnerRoleName', 'learner')
        .setParameter('learnerPersona', 'learner')
        .setParameter('suspendedStatus', 'suspended')
        .getRawMany();

      const topCourses: EnrolledCourseRankDto[] = topCoursesRaw.map(
        (course, index) => ({
          courseId: course.courseId,
          title: course.title || 'Untitled Course',
          learnersEnrolled: parseInt(course.learnersEnrolled) || 0,
          rank: index + 1,
        }),
      );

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
   * Get total instructors statistics
   */
  private async getTotalInstructors(
    organizationId: string,
  ): Promise<TotalInstructorsDto> {
    try {
      let totalQuery = this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('(role.name = :instructorRoleName OR role.persona = :instructorPersona)')
        .setParameter('instructorRoleName', 'instructor')
        .setParameter('instructorPersona', 'instructor');

      const total = await totalQuery.getCount();

      // Active instructors (status = 1)
      let activeQuery = this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('(role.name = :instructorRoleName OR role.persona = :instructorPersona)')
        .andWhere('user.status = :status', { status: 1 })
        .setParameter('instructorRoleName', 'instructor')
        .setParameter('instructorPersona', 'instructor');

      const active = await activeQuery.getCount();
      const inactive = total - active;

      return {
        total,
        active,
        inactive,
      };
    } catch (error) {
      this.logger.error('Error in getTotalInstructors:', error);
      return {
        total: 0,
        active: 0,
        inactive: 0,
      };
    }
  }

  /**
   * Get total coaches statistics
   */
  private async getTotalCoach(organizationId: string): Promise<TotalCoachDto> {
    try {
      let totalQuery = this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('(role.name = :coachRoleName OR role.persona = :coachPersona)')
        .setParameter('coachRoleName', 'coach')
        .setParameter('coachPersona', 'coach');

      const total = await totalQuery.getCount();

      // Active coaches (status = 1)
      let activeQuery = this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user.userOrganizations', 'userOrg')
        .innerJoin('user.roles', 'role')
        .where('userOrg.organizationId = :organizationId', { organizationId })
        .andWhere('(role.name = :coachRoleName OR role.persona = :coachPersona)')
        .andWhere('user.status = :status', { status: 1 })
        .setParameter('coachRoleName', 'coach')
        .setParameter('coachPersona', 'coach');

      const active = await activeQuery.getCount();
      const inactive = total - active;

      return {
        total,
        active,
        inactive,
      };
    } catch (error) {
      this.logger.error('Error in getTotalCoach:', error);
      return {
        total: 0,
        active: 0,
        inactive: 0,
      };
    }
  }

  /**
   * Get total case management statistics
   */
  private async getTotalCase(organizationId: string): Promise<TotalCaseDto> {
    try {
      const total = await this.caseRepository
        .createQueryBuilder('case')
        .where('case.organizationId = :organizationId', { organizationId })
        .getCount();

      // Unresolved cases (open or in_progress)
      const unresolved = await this.caseRepository
        .createQueryBuilder('case')
        .where('case.organizationId = :organizationId', { organizationId })
        .andWhere('case.status IN (:...statuses)', {
          statuses: [CaseStatus.OPEN, CaseStatus.IN_PROGRESS],
        })
        .getCount();

      return {
        total,
        unresolved,
      };
    } catch (error) {
      this.logger.error('Error in getTotalCase:', error);
      return {
        total: 0,
        unresolved: 0,
      };
    }
  }

  /**
   * Get organizations list for dropdown (for admin users)
   */
  async getOrganizationsListForAdmin(user: any): Promise<OrganizationListItemDto[]> {
    try {
      const userOrgIds = TenantFilterUtils.getUserOrganizationIds(user);
      
      if (userOrgIds.length === 0) {
        return [];
      }

      const organizations = await this.organizationRepository
        .createQueryBuilder('organization')
        .where('organization.organizationId IN (:...organizationIds)', {
          organizationIds: userOrgIds,
        })
        .select(['organization.organizationId', 'organization.name', 'organization.status'])
        .orderBy('organization.name', 'ASC')
        .getMany();

      return organizations.map((org) => ({
        organizationId: org.organizationId,
        name: org.name,
        status: org.status || 'unknown',
      }));
    } catch (error) {
      this.logger.error('Error in getOrganizationsListForAdmin:', error);
      return [];
    }
  }
}
