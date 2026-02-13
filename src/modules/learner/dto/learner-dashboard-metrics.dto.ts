import { ApiProperty } from '@nestjs/swagger';

export class TimeSpentBreakdownDto {
  @ApiProperty({ description: 'Total time spent in hours (all-time)', example: 42.75 })
  totalHours: number;

  @ApiProperty({
    description: 'Total hours spent recently on a daily window (configuration: last 30 days aggregated)',
    example: 10.5,
  })
  daily: number;

  @ApiProperty({
    description: 'Total hours spent in recent weeks (configuration: last 12 weeks aggregated)',
    example: 25.75,
  })
  weekly: number;

  @ApiProperty({
    description: 'Total hours spent in recent months (configuration: last 12 months aggregated)',
    example: 80.25,
  })
  monthly: number;
}

export class RecentActivityTrendPointDto {
  @ApiProperty({ description: 'UTC date bucket (YYYY-MM-DD)', example: '2026-02-06' })
  date: string;

  @ApiProperty({
    description: 'Total learning hours for that date bucket',
    example: 0.5,
  })
  hours: number;
}

export class RecentActivityTrendDto {
  @ApiProperty({
    description: 'Trend range window',
    example: 'last7Days',
  })
  range: string;

  @ApiProperty({
    description: 'Daily buckets for recent activity trend (for bar chart)',
    type: [RecentActivityTrendPointDto],
  })
  data: RecentActivityTrendPointDto[];

  @ApiProperty({
    description: 'Sum of all buckets in the trend window (hours)',
    example: 3.25,
  })
  totalHours: number;
}

export class TimeSpentByCourseItemDto {
  @ApiProperty({ description: 'Course ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  courseId: string;

  @ApiProperty({ description: 'Course title', example: 'Introduction to TypeScript' })
  courseTitle: string;

  @ApiProperty({
    description: 'Total time spent in this course (hours). When complete, shows full hours (max of time spent and estimated total if available).',
    example: 5.25,
  })
  hours: number;

  @ApiProperty({
    description: 'Completion status: complete when overall_progress_percentage is 100% or course is completed',
    enum: ['complete', 'in_progress', 'not_started'],
    example: 'in_progress',
  })
  status: 'complete' | 'in_progress' | 'not_started';

  @ApiProperty({
    description: 'Course stated duration (as entered for the course) in minutes',
    example: 300,
    nullable: true,
  })
  courseDurationMinutes: number | null;

  @ApiProperty({
    description: 'Course stated duration in hours (courseDurationMinutes / 60)',
    example: 5,
    nullable: true,
  })
  courseDurationHours: number | null;
}

export class LearnerDashboardMetricsDto {
  @ApiProperty({
    description:
      'OngoingEnrolledCourses: Total count of courses the learner is enrolled in (excludes dropped/suspended). Includes both active and completed enrollments.',
    example: 6,
  })
  ongoingEnrolledCourses: number;

  @ApiProperty({
    description:
      'ActiveEnrolledCourses: Count of enrolled courses not yet completed (excludes completed/dropped/suspended).',
    example: 3,
  })
  activeEnrolledCourses: number;

  @ApiProperty({
    description:
      'CertificateEarned: Count of certificates earned by the learner. Currently derived from completed courses (1 certificate per completed course).',
    example: 3,
  })
  certificatesEarned: number;

  @ApiProperty({
    description: 'CompletedCourses: Total number of courses completed for that learner.',
    example: 3,
  })
  completedCourses: number;

  @ApiProperty({
    description:
      'RecentActivityHours: Sum of total_time_spent (hours) for courses whose last_accessed is in the last 7 days.',
    example: 1.25,
  })
  recentActivityHours: number;

  @ApiProperty({
    description:
      'RecentActivityTrend: Bar-chart ready daily buckets for recent learning activity (default: last 7 days).',
    type: RecentActivityTrendDto,
  })
  recentActivityTrend: RecentActivityTrendDto;

  @ApiProperty({
    description:
      'TimeSpentByCourse: Per-course time spent (hours) from total_time_spent, for bar chart UI.',
    type: [TimeSpentByCourseItemDto],
  })
  timeSpentByCourse: TimeSpentByCourseItemDto[];

  @ApiProperty({
    description:
      'TimeSpent: Total time spent across all learning sessions (all-time) + daily/weekly/monthly breakdowns.',
    type: TimeSpentBreakdownDto,
  })
  timeSpent: TimeSpentBreakdownDto;
}


