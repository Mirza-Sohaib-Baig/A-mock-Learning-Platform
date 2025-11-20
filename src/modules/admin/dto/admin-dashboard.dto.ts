import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UserStatsDto {
  @ApiProperty({ description: 'Total number of users' })
  totalUsers: number;

  @ApiProperty({ description: 'Number of active users' })
  activeUsers: number;

  @ApiProperty({ description: 'Number of new users this month' })
  newUsersThisMonth: number;

  @ApiProperty({ description: 'Number of users by role' })
  usersByRole: Record<string, number>;

  @ApiProperty({ description: 'Number of users by status' })
  usersByStatus: Record<string, number>;
}

export class CourseStatsDto {
  @ApiProperty({ description: 'Total number of courses' })
  totalCourses: number;

  @ApiProperty({ description: 'Number of published courses' })
  publishedCourses: number;

  @ApiProperty({ description: 'Number of draft courses' })
  draftCourses: number;

  @ApiProperty({ description: 'Number of courses by level' })
  coursesByLevel: Record<string, number>;

  @ApiProperty({ description: 'Number of courses by language' })
  coursesByLanguage: Record<string, number>;

  @ApiProperty({ description: 'Number of courses by delivery mode' })
  coursesByDeliveryMode: Record<string, number>;

  @ApiProperty({ description: 'Total enrollments across all courses' })
  totalEnrollments: number;

  @ApiProperty({ description: 'Average enrollments per course' })
  averageEnrollmentsPerCourse: number;

  @ApiProperty({ description: 'Top 5 popular courses by enrollment' })
  popularCourses: Array<{
    courseId: string;
    title: string;
    instructorName: string;
    enrollmentCount: number;
    createdAt: Date;
  }>;
}

export class ExamStatsDto {
  @ApiProperty({ description: 'Total number of exams' })
  totalExams: number;

  @ApiProperty({ description: 'Number of published exams' })
  publishedExams: number;

  @ApiProperty({ description: 'Number of draft exams' })
  draftExams: number;

  @ApiProperty({ description: 'Number of exams by type' })
  examsByType: Record<string, number>;

  @ApiProperty({ description: 'Total exam attempts' })
  totalAttempts: number;

  @ApiProperty({ description: 'Average exam score' })
  averageScore: number;

  @ApiProperty({ description: 'Pass rate percentage' })
  passRate: number;
}

export class ResourceStatsDto {
  @ApiProperty({ description: 'Total number of resources' })
  totalResources: number;

  @ApiProperty({ description: 'Number of resources by type' })
  resourcesByType: Record<string, number>;

  @ApiProperty({ description: 'Total resource downloads' })
  totalDownloads: number;

  @ApiProperty({ description: 'Most downloaded resources' })
  topResources: Array<{
    resourceId: string;
    title: string;
    downloadCount: number;
  }>;
}

export class SystemStatsDto {
  @ApiProperty({ description: 'Total storage used in MB' })
  totalStorageUsed: number;

  @ApiProperty({ description: 'Number of active sessions' })
  activeSessions: number;

  @ApiProperty({ description: 'System uptime in hours' })
  systemUptime: number;

  @ApiProperty({ description: 'Last backup date' })
  lastBackupDate: Date;

  @ApiProperty({ description: 'Database size in MB' })
  databaseSize: number;
}

export class RecentActivityDto {
  @ApiProperty({ description: 'Recent user registrations' })
  recentRegistrations: Array<{
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    createdAt: Date;
  }>;

  @ApiProperty({ description: 'Recent course creations' })
  recentCourseCreations: Array<{
    courseId: string;
    title: string;
    instructorName: string;
    createdAt: Date;
    learnerCount: number;
    status: string;
  }>;

  @ApiProperty({ description: 'Recent exam completions' })
  recentExamCompletions: Array<{
    examId: string;
    examTitle: string;
    userName: string;
    score: number;
    completedAt: Date;
  }>;
}

export class AdminDashboardResponseDto {
  @ApiProperty({ description: 'User statistics', type: UserStatsDto })
  userStats: UserStatsDto;

  @ApiProperty({ description: 'Course statistics', type: CourseStatsDto })
  courseStats: CourseStatsDto;

  @ApiProperty({ description: 'Exam statistics', type: ExamStatsDto })
  examStats: ExamStatsDto;

  @ApiProperty({ description: 'Resource statistics', type: ResourceStatsDto })
  resourceStats: ResourceStatsDto;

  @ApiProperty({ description: 'System statistics', type: SystemStatsDto })
  systemStats: SystemStatsDto;

  @ApiProperty({ description: 'Recent activity', type: RecentActivityDto })
  recentActivity: RecentActivityDto;

  @ApiProperty({ description: 'Last updated timestamp' })
  lastUpdated: Date;
}

export class AdminAnalyticsQueryDto {
  @ApiProperty({ description: 'Start date for analytics', required: false })
  startDate?: string;

  @ApiProperty({ description: 'End date for analytics', required: false })
  endDate?: string;

  @ApiProperty({
    description: 'Number of days for trend analysis',
    required: false,
    default: 30,
  })
  days?: number;

  @ApiProperty({
    description: 'Group by period (day, week, month)',
    required: false,
    default: 'day',
  })
  groupBy?: 'day' | 'week' | 'month';
}

// New DTOs for User Story 1365 requirements
export class KeyMetricsDto {
  @ApiProperty({ description: 'Total number of users' })
  totalUsers: number;

  @ApiProperty({ description: 'Total number of courses' })
  totalCourses: number;

  @ApiProperty({
    description: 'Top completion category with completion percentage',
  })
  topCompletionCategory: {
    courseName: string;
    completionPercentage: number;
  };

  @ApiProperty({ description: 'Most enrolled course' })
  mostEnrolledCourse: {
    courseName: string;
    enrollmentCount: number;
  };

  @ApiProperty({ description: 'Top completed course with completion ratio' })
  topCompletedCourse: {
    courseName: string;
    completedUsers: number;
    totalEnrolledUsers: number;
    completionRatio: number;
  };
}

export class CoursePopularityDto {
  @ApiProperty({ description: 'Course name' })
  courseName: string;

  @ApiProperty({ description: 'Number of learners enrolled' })
  learnersEnrolled: number;
}

export class CoursePopularityResponseDto {
  @ApiProperty({
    description: 'Course popularity data',
    type: [CoursePopularityDto],
  })
  courses: CoursePopularityDto[];

  @ApiProperty({ description: 'Filter period applied' })
  filterPeriod: string;
}

export class RecentCourseDto {
  @ApiProperty({ description: 'Course name' })
  courseName: string;

  @ApiProperty({ description: 'Number of enrolled learners' })
  enrolledLearners: number;

  @ApiProperty({ description: 'Date the course was created' })
  createdAt: Date;

  @ApiProperty({ description: 'Course status' })
  status: string;
}

export class RecentCoursesResponseDto {
  @ApiProperty({ description: 'Recent courses', type: [RecentCourseDto] })
  courses: RecentCourseDto[];
}

export class PopularCourseDto {
  @ApiProperty({ description: 'Course name' })
  courseName: string;

  @ApiProperty({ description: 'Number of learners enrolled' })
  learnersEnrolled: number;

  @ApiProperty({ description: 'Course ID' })
  courseId: string;
}

export class PopularCoursesResponseDto {
  @ApiProperty({
    description: 'Top 5 popular courses',
    type: [PopularCourseDto],
  })
  courses: PopularCourseDto[];
}

export class AdminDashboardV2ResponseDto {
  @ApiProperty({ description: 'Key metrics', type: KeyMetricsDto })
  keyMetrics: KeyMetricsDto;

  @ApiProperty({
    description: 'Recent courses',
    type: RecentCoursesResponseDto,
  })
  recentCourses: RecentCoursesResponseDto;

  @ApiProperty({
    description: 'Popular courses',
    type: PopularCoursesResponseDto,
  })
  popularCourses: PopularCoursesResponseDto;
}

export class CoursePopularityFilterDto {
  @ApiProperty({ description: 'Filter by month (YYYY-MM)', required: false })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiProperty({ description: 'Filter by year (YYYY)', required: false })
  @IsOptional()
  @IsString()
  year?: string;

  @ApiProperty({
    description: 'Custom start date (YYYY-MM-DD)',
    required: false,
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({ description: 'Custom end date (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsString()
  endDate?: string;
}
