import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsDateString,
  IsIn,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ActivityHoursFilterDto {
  @ApiProperty({
    description: 'Filter by month, year, or custom date range',
    enum: ['month', 'year', 'custom'],
    required: false,
    default: 'month',
  })
  @IsOptional()
  @IsIn(['month', 'year', 'custom'])
  filterBy?: string = 'month';

  @ApiProperty({
    description: 'Start date for custom filter (YYYY-MM-DD format)',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({
    description: 'End date for custom filter (YYYY-MM-DD format)',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({
    description: 'Month (1-12) for month filter',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @ApiProperty({
    description: 'Year for month/year filter',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2030)
  year?: number;
}

export class AssignmentsFilterDto {
  @ApiProperty({
    description: 'Filter assignments by status',
    enum: ['pending', 'completed', 'all'],
    required: false,
    default: 'all',
  })
  @IsOptional()
  @IsIn(['pending', 'completed', 'all'])
  status?: string = 'all';

  @ApiProperty({
    description: 'Filter by course ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiProperty({
    description: 'Sort by field',
    enum: ['dueDate', 'title', 'courseName'],
    required: false,
    default: 'dueDate',
  })
  @IsOptional()
  @IsIn(['dueDate', 'title', 'courseName'])
  sortBy?: string = 'dueDate';

  @ApiProperty({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    required: false,
    default: 'ASC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: string = 'ASC';
}

export class WebinarsFilterDto {
  @ApiProperty({
    description: 'Filter webinars by status',
    enum: ['upcoming', 'registered', 'all'],
    required: false,
    default: 'upcoming',
  })
  @IsOptional()
  @IsIn(['upcoming', 'registered', 'all'])
  status?: string = 'upcoming';

  @ApiProperty({
    description: 'Number of days to look ahead for upcoming webinars',
    required: false,
    default: 30,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  daysAhead?: number = 30;
}

export class TrackCourseTimeDto {
  @ApiProperty({
    description: 'Course ID to track time for',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  courseId: string;

  @ApiProperty({
    description: 'Time spent in seconds',
    example: 30,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  timeSpent: number;

  @ApiProperty({
    description: 'Timestamp when the time was tracked',
    example: '2024-01-15T10:30:00Z',
  })
  @IsDateString()
  timestamp: string;
}

