import { IsArray, IsUUID, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EligibleStudentsRequestDto {
  @ApiProperty({
    description: 'Array of exam IDs to check eligibility for',
    type: [String],
    example: [
      '123e4567-e89b-12d3-a456-426614174000',
      '123e4567-e89b-12d3-a456-426614174001',
    ],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  examIds: string[];

  @ApiPropertyOptional({
    description: 'Search term to filter students by name or email',
    example: 'john',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
  })
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of students per page',
    example: 10,
  })
  @IsOptional()
  limit?: number = 10;
}

export class EligibleExamDto {
  @ApiProperty({ description: 'Exam ID' })
  examId: string;

  @ApiProperty({ description: 'Exam title' })
  examTitle: string;

  @ApiProperty({ description: 'Exam type' })
  examType: string;

  @ApiProperty({ description: 'Exam date' })
  examDate: Date;

  @ApiProperty({ description: 'Number of students who have taken this exam' })
  studentsTaken: number;

  @ApiProperty({ description: 'Available timeslots count' })
  availableTimeslots: number;

  @ApiProperty({ description: 'Total timeslots count' })
  totalTimeslots: number;
}

export class EnrolledCourseDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  courseTitle: string;

  @ApiProperty({ description: 'Enrollment status' })
  enrollmentStatus: string;

  @ApiProperty({ description: 'Enrollment date' })
  enrollmentDate: Date;

  @ApiProperty({
    description: 'Exams in this course that the student is eligible for',
    type: [EligibleExamDto],
  })
  eligibleExams: EligibleExamDto[];
}

export class EligibleStudentDto {
  @ApiProperty({ description: 'Student user ID' })
  userId: string;

  @ApiProperty({ description: 'Student first name' })
  firstName: string;

  @ApiProperty({ description: 'Student last name' })
  lastName: string;

  @ApiProperty({ description: 'Student email' })
  email: string;

  @ApiProperty({ description: 'Student username' })
  username: string;

  @ApiProperty({
    description:
      'Courses the student is enrolled in that contain the selected exams',
    type: [EnrolledCourseDto],
  })
  enrolledCourses: EnrolledCourseDto[];

  @ApiProperty({
    description: 'Total number of eligible exams across all courses',
  })
  totalEligibleExams: number;
}

export class EligibleStudentsSummaryDto {
  @ApiProperty({ description: 'Total number of eligible students' })
  totalEligibleStudents: number;

  @ApiProperty({ description: 'Number of courses involved' })
  coursesInvolved: number;

  @ApiProperty({ description: 'Number of exams involved' })
  examsInvolved: number;

  @ApiProperty({ description: 'Total assignments possible (students × exams)' })
  totalPossibleAssignments: number;
}

export class EligibleStudentsResponseDto {
  @ApiProperty({
    description: 'List of eligible students',
    type: [EligibleStudentDto],
  })
  eligibleStudents: EligibleStudentDto[];

  @ApiProperty({
    description: 'Summary statistics',
    type: EligibleStudentsSummaryDto,
  })
  summary: EligibleStudentsSummaryDto;

  @ApiProperty({ description: 'Pagination info' })
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
