import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class TotalLearnersDto {
  @ApiProperty({ description: 'Total number of learners' })
  total: number;

  @ApiProperty({ description: 'Number of active learners (active in last 30 days)' })
  active: number;

  @ApiProperty({ description: 'Number of inactive learners' })
  inactive: number;
}

export class TotalCoursesDto {
  @ApiProperty({ description: 'Total number of courses in the organization' })
  total: number;
}

export class EnrolledCourseRankDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Number of learners enrolled' })
  learnersEnrolled: number;

  @ApiProperty({ description: 'Rank of the course (1-5)' })
  rank: number;
}

export class TotalEnrolledCoursesDto {
  @ApiProperty({ description: 'Total number of course enrollments' })
  totalEnrollments: number;

  @ApiProperty({
    description: 'Top 5 ranked courses by enrollment',
    type: [EnrolledCourseRankDto],
  })
  topCourses: EnrolledCourseRankDto[];
}

export class TotalInstructorsDto {
  @ApiProperty({ description: 'Total number of instructors' })
  total: number;

  @ApiProperty({ description: 'Number of active instructors' })
  active: number;

  @ApiProperty({ description: 'Number of inactive instructors' })
  inactive: number;
}

export class TotalCoachDto {
  @ApiProperty({ description: 'Total number of coaches' })
  total: number;

  @ApiProperty({ description: 'Number of active coaches' })
  active: number;

  @ApiProperty({ description: 'Number of inactive coaches' })
  inactive: number;
}

export class TotalCaseDto {
  @ApiProperty({ description: 'Total number of cases in the organization' })
  total: number;

  @ApiProperty({ description: 'Number of unresolved/open cases' })
  unresolved: number;
}

export class AdminDashboardV3ResponseDto {
  @ApiProperty({ description: 'Total learners statistics' })
  totalLearners: TotalLearnersDto;

  @ApiProperty({ description: 'Total courses statistics' })
  totalCourses: TotalCoursesDto;

  @ApiProperty({ description: 'Total enrolled courses statistics' })
  totalEnrolledCourses: TotalEnrolledCoursesDto;

  @ApiProperty({ description: 'Total instructors statistics' })
  totalInstructors: TotalInstructorsDto;

  @ApiProperty({ description: 'Total coaches statistics' })
  totalCoach: TotalCoachDto;

  @ApiProperty({ description: 'Total case management statistics' })
  totalCase: TotalCaseDto;
}

export class AdminDashboardV3QueryDto {
  @ApiProperty({
    description: 'Filter by organization ID (optional). If not provided, uses admin user organization.',
    required: false,
  })
  @IsOptional()
  @IsString()
  organizationId?: string;
}

export class OrganizationListItemDto {
  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Organization name' })
  name: string;

  @ApiProperty({ description: 'Organization status' })
  status: string;
}



