import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class TotalCustomersDto {
  @ApiProperty({ description: 'Total number of organizations (customers)' })
  total: number;

  @ApiProperty({ description: 'Number of active organizations' })
  active: number;

  @ApiProperty({ description: 'Number of inactive organizations' })
  inactive: number;
}

export class TotalUsersDto {
  @ApiProperty({ description: 'Total number of users' })
  total: number;

  @ApiProperty({ description: 'Number of active users' })
  active: number;

  @ApiProperty({ description: 'Number of inactive users' })
  inactive: number;
}

export class EnrolledCourseDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Number of learners enrolled in this course' })
  learnersCount: number;

  @ApiProperty({ description: 'Organization ID (if applicable)' })
  organizationId?: string | null;

  @ApiProperty({ description: 'Organization name (if applicable)' })
  organizationName?: string | null;
}

export class TotalEnrolledCoursesDto {
  @ApiProperty({ description: 'Total number of course enrollments' })
  totalEnrollments: number;

  @ApiProperty({
    description: 'Top 5 courses with most learners enrolled',
    type: [EnrolledCourseDto],
  })
  topCourses: EnrolledCourseDto[];
}

export class CoursePopularityDataDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  courseName: string;

  @ApiProperty({ description: 'Number of learners enrolled' })
  learnersEnrolled: number;

  @ApiProperty({
    description: 'Number of learners who have completed this course',
  })
  learnersCompleted: number;

  @ApiProperty({ description: 'Organization ID (if applicable)' })
  organizationId?: string | null;

  @ApiProperty({ description: 'Organization name (if applicable)' })
  organizationName?: string | null;
}

export class CoursePopularityVisualizationDto {
  @ApiProperty({
    description: 'Course popularity data for bar chart visualization',
    type: [CoursePopularityDataDto],
  })
  courses: CoursePopularityDataDto[];

  @ApiProperty({ description: 'Filter period applied (if any)' })
  filterPeriod?: string;
}

export class InstructorStatisticsDto {
  @ApiProperty({ description: 'Instructor user ID' })
  instructorId: string;

  @ApiProperty({ description: 'Instructor full name' })
  instructorName: string;

  @ApiProperty({
    description: 'Organization name (if filtered by organizationId)',
    required: false,
  })
  organizationName?: string | null;

  @ApiProperty({
    description:
      'Total number of unique students who have completed courses assigned to this instructor',
  })
  totalStudentsTaught: number;

  @ApiProperty({
    description: 'Total number of courses assigned to this instructor',
  })
  totalAssignedCourses: number;

  @ApiProperty({
    description:
      'Total number of active learners currently enrolled in this instructor\'s courses',
  })
  activeLearners: number;
}

export class InstructorStatisticsListDto {
  @ApiProperty({
    description: 'List of instructor statistics with their names',
    type: [InstructorStatisticsDto],
  })
  instructors: InstructorStatisticsDto[];

  @ApiProperty({ description: 'Total number of instructors' })
  total: number;
}

export class SuperadminDashboardResponseDto {
  @ApiProperty({ description: 'Total customers (organizations) statistics' })
  totalCustomers: TotalCustomersDto;

  @ApiProperty({ description: 'Total users statistics' })
  totalUsers: TotalUsersDto;

  @ApiProperty({ description: 'Total enrolled courses statistics' })
  totalEnrolledCourses: TotalEnrolledCoursesDto;

  @ApiProperty({
    description: 'Course popularity data for visualization',
  })
  coursePopularityVisualization: CoursePopularityVisualizationDto;

  @ApiProperty({
    description: 'Instructor statistics with names',
  })
  instructorStatistics: InstructorStatisticsListDto;
}

export class SuperadminDashboardQueryDto {
  @ApiProperty({
    description: 'Filter by organization ID (optional)',
    required: false,
  })
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiProperty({
    description: 'Include course popularity visualization data',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  includeVisualization?: boolean;

  @ApiProperty({
    description: 'Filter by month for course popularity (YYYY-MM)',
    required: false,
  })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiProperty({
    description: 'Filter by year for course popularity (YYYY)',
    required: false,
  })
  @IsOptional()
  @IsString()
  year?: string;

  @ApiProperty({
    description: 'Custom start date for course popularity (YYYY-MM-DD)',
    required: false,
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({
    description: 'Custom end date for course popularity (YYYY-MM-DD)',
    required: false,
  })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class OrganizationListItemDto {
  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Organization name' })
  name: string;

  @ApiProperty({ description: 'Organization status' })
  status: string;
}

