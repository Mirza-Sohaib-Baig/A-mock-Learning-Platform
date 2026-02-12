import { ApiProperty } from '@nestjs/swagger';
import { Course } from '../entities/course.entity';

// Extended Course type that includes enrollment count and organization name
export interface CourseWithEnrollmentCount extends Course {
  enrolledStudentsCount: number;
  organizationName?: string | null;
}

export class PaginatedCoursesResponseDto {
  @ApiProperty({
    description: 'Array of courses with enrollment counts',
    type: [Course],
  })
  items: CourseWithEnrollmentCount[];

  @ApiProperty({
    description: 'Total number of courses',
    example: 25,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 3,
  })
  totalPages: number;
}
