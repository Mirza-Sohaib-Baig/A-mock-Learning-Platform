import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Exam } from '../../exams/entities/exam.entity';
import { Resource } from '../../resources/entities/resource.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { ExamInstance } from '../../exams/entities/exam-instance.entity';
import { CourseQuizAttempt } from '../../course-quizzes/entities/course-quiz-attempt.entity';
import { 
  AdminDashboardResponseDto, 
  UserStatsDto, 
  CourseStatsDto, 
  ExamStatsDto, 
  ResourceStatsDto, 
  SystemStatsDto, 
  RecentActivityDto,
  AdminAnalyticsQueryDto 
} from '../dto/admin-dashboard.dto';

@Injectable()
export class AdminService {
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
  ) {}

  async getDashboardData(): Promise<AdminDashboardResponseDto> {
    try {
      const [
        userStats,
        courseStats,
        examStats,
        resourceStats,
        systemStats,
        recentActivity
      ] = await Promise.all([
        this.getUserStats(),
        this.getCourseStats(),
        this.getExamStats(),
        this.getResourceStats(),
        this.getSystemStats(),
        this.getRecentActivity()
      ]);

      return {
        userStats,
        courseStats,
        examStats,
        resourceStats,
        systemStats,
        recentActivity,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Error in getDashboardData:', error);
      throw error;
    }
  }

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
        usersByStatus: usersByStatusMap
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
        usersByStatus: {}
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

    const coursesByDeliveryModeMap = coursesByDeliveryMode.reduce((acc, item) => {
      acc[item.deliveryMode || 'Unknown'] = parseInt(item.count);
      return acc;
    }, {});

    // Enrollment statistics
    const totalEnrollments = await this.enrollmentRepository.count();
    console.log('📊 Total enrollments found:', totalEnrollments);
    const averageEnrollmentsPerCourse = totalCourses > 0 ? totalEnrollments / totalCourses : 0;

    // Popular courses (top 5 by enrollment count)
    const popularCourses = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.enrollments', 'enrollments')
      .orderBy('course.dateCreated', 'DESC') // Order by creation date first
      .getMany();
    
    // Sort by enrollment count and take top 5
    const sortedPopularCourses = popularCourses
      .sort((a, b) => (b.enrollments?.length || 0) - (a.enrollments?.length || 0))
      .slice(0, 5);
    
    console.log('📊 Popular courses with relationships:', sortedPopularCourses);
    console.log('📊 First popular course:', sortedPopularCourses[0] ? {
      title: sortedPopularCourses[0].title,
      instructorName: sortedPopularCourses[0].instructor ? `${sortedPopularCourses[0].instructor.firstName} ${sortedPopularCourses[0].instructor.lastName}` : 'No instructor',
      enrollmentCount: sortedPopularCourses[0].enrollments?.length || 0
    } : 'No courses found');

      return {
        totalCourses,
        publishedCourses,
        draftCourses,
        coursesByLevel: coursesByLevelMap,
        coursesByLanguage: coursesByLanguageMap,
        coursesByDeliveryMode: coursesByDeliveryModeMap,
        totalEnrollments,
        averageEnrollmentsPerCourse: Math.round(averageEnrollmentsPerCourse * 100) / 100,
        popularCourses: sortedPopularCourses.map(course => ({
          courseId: course.courseId,
          title: course.title || 'Untitled Course',
          instructorName: course.instructor ? `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim() : 'Unknown Instructor',
          enrollmentCount: course.enrollments ? course.enrollments.length : 0,
          createdAt: course.dateCreated || new Date()
        }))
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
        popularCourses: []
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

    const averageScore = examScores?.averageScore ? parseFloat(examScores.averageScore) : 0;
    
    // Pass rate (assuming 70% is passing)
    const passedAttempts = await this.examInstanceRepository
      .createQueryBuilder('instance')
      .where('instance.status = :status', { status: 'submitted' })
      .andWhere('instance.score >= :passingScore', { passingScore: 70 })
      .getCount();

    const passRate = totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0;

      return {
        totalExams,
        publishedExams,
        draftExams,
        examsByType: examsByTypeMap,
        totalAttempts,
        averageScore: Math.round(averageScore * 100) / 100,
        passRate: Math.round(passRate * 100) / 100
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
        passRate: 0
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
      .select(['resource.resourceId', 'resource.title', 'resource.downloadCount'])
      .orderBy('resource.downloadCount', 'DESC')
      .limit(5)
      .getMany();

      return {
        totalResources,
        resourcesByType: resourcesByTypeMap,
        totalDownloads: totalDownloads?.totalDownloads || 0,
        topResources: topResources.map(resource => ({
          resourceId: resource.resourceId,
          title: resource.title,
          downloadCount: resource.downloadCount || 0
        }))
      };
    } catch (error) {
      console.error('Error in getResourceStats:', error);
      return {
        totalResources: 0,
        resourcesByType: {},
        totalDownloads: 0,
        topResources: []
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
      databaseSize: 0 // Would need database size query
    };
  }

  async getRecentActivity(): Promise<RecentActivityDto> {
    try {
      // Recent user registrations (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentRegistrations = await this.userRepository
      .createQueryBuilder('user')
      .select(['user.userId', 'user.firstName', 'user.lastName', 'user.email', 'user.dateCreated'])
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
    
    console.log('📊 Recent course creations with relationships:', recentCourseCreations);
    console.log('📊 First course instructor:', recentCourseCreations[0]?.instructor);
    console.log('📊 First course instructor details:', recentCourseCreations[0] ? {
      instructorExists: !!recentCourseCreations[0].instructor,
      instructorFirstName: recentCourseCreations[0].instructor?.firstName,
      instructorLastName: recentCourseCreations[0].instructor?.lastName,
      instructorEmail: recentCourseCreations[0].instructor?.email
    } : 'No courses found');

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
        recentRegistrations: recentRegistrations.map(user => ({
          userId: user.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          createdAt: user.dateCreated
        })),
        recentCourseCreations: recentCourseCreations.map(course => ({
          courseId: course.courseId,
          title: course.title || 'Untitled Course',
          instructorName: course.instructor ? `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim() : 'Unknown Instructor',
          createdAt: course.dateCreated || new Date(),
          learnerCount: course.enrollments ? course.enrollments.length : 0,
          status: 'Active' // Default status since Course entity doesn't have status field
        })),
        recentExamCompletions: recentExamCompletions.map(instance => ({
          examId: instance.examId,
          examTitle: instance.exam?.title || 'Unknown Exam',
          userName: `${instance.user?.firstName || ''} ${instance.user?.lastName || ''}`.trim(),
          score: instance.score || 0,
          completedAt: instance.submittedAt || new Date()
        }))
      };
    } catch (error) {
      console.error('Error in getRecentActivity:', error);
      return {
        recentRegistrations: [],
        recentCourseCreations: [],
        recentExamCompletions: []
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
      retentionRates: {}
    };
  }

  async getCourseAnalytics(query: AdminAnalyticsQueryDto) {
    // Implementation for detailed course analytics
    // This would include enrollment trends, completion rates, etc.
    return {
      enrollmentTrends: [],
      completionRates: {},
      popularCourses: []
    };
  }

  async getExamAnalytics(query: AdminAnalyticsQueryDto) {
    // Implementation for detailed exam analytics
    // This would include performance trends, question analysis, etc.
    return {
      performanceTrends: [],
      questionAnalysis: {},
      difficultyMetrics: {}
    };
  }
}
