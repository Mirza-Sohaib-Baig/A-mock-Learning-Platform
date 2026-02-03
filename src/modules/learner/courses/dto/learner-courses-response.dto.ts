import { ApiProperty } from '@nestjs/swagger';
import { Course } from '../../../courses/entities/course.entity';

export class LearnerCourseResponseDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course description' })
  description: string;

  @ApiProperty({ description: 'Course image URL (full SAS or blob URL when set)' })
  imageUrl: string | null;

  @ApiProperty({ description: 'Course duration in minutes' })
  duration: number;

  @ApiProperty({ description: 'Course level' })
  level: string;

  @ApiProperty({ description: 'Course language' })
  language: string;

  @ApiProperty({ description: 'Course delivery mode' })
  deliveryMode: string;

  @ApiProperty({ description: 'Course bucket URL' })
  bucketUrl: string;

  @ApiProperty({ description: 'GitHub repository URL' })
  githubRepoUrl: string;

  @ApiProperty({ description: 'Date created' })
  dateCreated: Date;

  @ApiProperty({ description: 'Last updated' })
  updatedAt: Date;

  @ApiProperty({ description: 'Instructor information' })
  instructor: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ description: 'Course manifest' })
  manifest: any;

  @ApiProperty({
    description: 'Whether the course is favorited by the current user',
    required: false,
    example: true,
  })
  isFavorited?: boolean;

  @ApiProperty({
    description: 'Enrollment information (only for enrolled courses)',
    required: false,
  })
  enrollment?: {
    enrollmentId: string;
    enrollmentStatus: string;
    enrollmentDate: Date;
    progressPercentage: number;
  };

  @ApiProperty({
    description: 'Course rating information (only for rated courses)',
    required: false,
  })
  rating?: {
    averageRating: number;
    ratingCount: number;
  };

  @ApiProperty({
    description: 'Course popularity information (only for popular courses)',
    required: false,
  })
  popularity?: {
    enrollmentCount: number;
  };
}

export class PaginatedLearnerCoursesResponseDto {
  @ApiProperty({ description: 'Array of courses' })
  courses: LearnerCourseResponseDto[];

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of courses' })
  total: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;

  @ApiProperty({ description: 'Whether there is a next page' })
  hasNextPage: boolean;

  @ApiProperty({ description: 'Whether there is a previous page' })
  hasPrevPage: boolean;
}
