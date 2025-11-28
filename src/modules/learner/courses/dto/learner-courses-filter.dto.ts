import {
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  Min,
  Max,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export enum CourseLevel {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced',
}

export enum DeliveryMode {
  ONLINE = 'Online',
  OFFLINE = 'Offline',
  HYBRID = 'Hybrid',
}

export enum CourseTab {
  ALL_AVAILABLE = 'all-available',
  ENROLLED = 'enrolled',
  POPULAR = 'popular',
  TOP_RATED = 'top-rated',
  FAVORITES = 'favorites',
}

export class LearnerCoursesFilterDto {
  @ApiProperty({
    description: 'Tab to filter courses by view type',
    required: false,
    enum: CourseTab,
    default: CourseTab.ALL_AVAILABLE,
    example: CourseTab.ALL_AVAILABLE,
  })
  @IsOptional()
  @IsEnum(CourseTab)
  tab?: CourseTab = CourseTab.ALL_AVAILABLE;

  @ApiProperty({
    description: 'Search term for course title or description',
    required: false,
    example: 'programming',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Course level filter',
    required: false,
    enum: CourseLevel,
    example: CourseLevel.BEGINNER,
  })
  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @ApiProperty({
    description: 'Course language filter',
    required: false,
    example: 'English',
  })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiProperty({
    description: 'Course delivery mode filter',
    required: false,
    enum: DeliveryMode,
    example: DeliveryMode.ONLINE,
  })
  @IsOptional()
  @IsEnum(DeliveryMode)
  deliveryMode?: DeliveryMode;

  @ApiProperty({
    description: 'Instructor ID filter (must be a valid UUID)',
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsUUID(4, { message: 'Instructor ID must be a valid UUID' })
  instructorId?: string;

  @ApiProperty({
    description: 'Page number for pagination',
    required: false,
    minimum: 1,
    default: 1,
    example: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Number of items per page',
    required: false,
    minimum: 1,
    maximum: 100,
    default: 10,
    example: 10,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiProperty({
    description: 'Sort field',
    required: false,
    enum: [
      'title',
      'dateCreated',
      'duration',
      'level',
      'rating',
      'popularity',
      'enrollmentCount',
    ],
    default: 'dateCreated',
    example: 'dateCreated',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'dateCreated';

  @ApiProperty({
    description: 'Sort order',
    required: false,
    enum: ['ASC', 'DESC'],
    default: 'DESC',
    example: 'DESC',
  })
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}
