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
      'RecentActivityHours: Learning hours spent across all courses in the last 24 hours.',
    example: 1.25,
  })
  recentActivityHours: number;

  @ApiProperty({
    description:
      'TimeSpent: Total time spent across all learning sessions (all-time) + daily/weekly/monthly breakdowns.',
    type: TimeSpentBreakdownDto,
  })
  timeSpent: TimeSpentBreakdownDto;
}


