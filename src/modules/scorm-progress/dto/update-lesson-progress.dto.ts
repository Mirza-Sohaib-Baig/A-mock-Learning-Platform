import {
  IsString,
  IsUUID,
  IsOptional,
  IsObject,
  IsEnum,
  IsNumber,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  LessonCompletionStatus,
  ContentType,
} from '../entities/lesson-progress.entity';

export class ContentProgressDto {
  @ApiProperty({ description: 'Content type' })
  @IsEnum(ContentType)
  type: ContentType;

  @ApiProperty({ description: 'Whether content is completed' })
  @IsBoolean()
  completed: boolean;

  @ApiProperty({ description: 'Progress percentage (0-100)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  progressPercentage: number;

  @ApiProperty({ description: 'Time spent in seconds' })
  @IsNumber()
  @Min(0)
  timeSpent: number;

  @ApiProperty({ description: 'Last accessed timestamp' })
  lastAccessed: Date;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: any;
}

export class UpdateLessonProgressDto {
  @ApiProperty({
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Lesson slug from course manifest',
    example: 'lesson-1-js-overview',
  })
  @IsString()
  lessonSlug: string;

  @ApiPropertyOptional({
    description: 'Module slug from course manifest',
    example: 'module-1-js-basics',
  })
  @IsOptional()
  @IsString()
  moduleSlug?: string;

  @ApiPropertyOptional({
    description: 'Lesson title',
    example: 'JavaScript Overview',
  })
  @IsOptional()
  @IsString()
  lessonTitle?: string;

  @ApiPropertyOptional({
    description: 'Lesson completion status',
    enum: LessonCompletionStatus,
  })
  @IsOptional()
  @IsEnum(LessonCompletionStatus)
  completionStatus?: LessonCompletionStatus;

  @ApiPropertyOptional({
    description: 'Progress percentage (0-100)',
    example: 75,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  progressPercentage?: number;

  @ApiPropertyOptional({
    description: 'Time spent in seconds',
    example: 1800,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  timeSpent?: number;

  @ApiPropertyOptional({
    description: 'Score achieved (if applicable)',
    example: 85,
  })
  @IsOptional()
  @IsNumber()
  score?: number;

  @ApiPropertyOptional({
    description: 'Passing score required',
    example: 70,
  })
  @IsOptional()
  @IsNumber()
  passingScore?: number;

  @ApiPropertyOptional({
    description: 'Whether the lesson was passed',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  passed?: boolean;

  @ApiPropertyOptional({
    description: 'Current bookmark/position in content',
    example: 'video_timestamp_300',
  })
  @IsOptional()
  @IsString()
  bookmark?: string;

  @ApiPropertyOptional({
    description: 'Detailed progress for individual content items',
    example: {
      'module-1/lesson-1/video.mp4': {
        type: 'video',
        completed: true,
        progressPercentage: 100,
        timeSpent: 600,
        lastAccessed: '2023-12-01T10:00:00Z',
      },
    },
  })
  @IsOptional()
  @IsObject()
  contentProgress?: { [contentPath: string]: ContentProgressDto };

  @ApiPropertyOptional({
    description: 'SCORM-specific tracking data',
    example: {
      completionStatus: 'completed',
      successStatus: 'passed',
      progressMeasure: 1.0,
      suspendData: '{"page": 10}',
      lessonLocation: 'page_10',
      sessionTime: 1800,
      totalTime: 3600,
    },
  })
  @IsOptional()
  @IsObject()
  scormData?: {
    completionStatus?: string;
    successStatus?: string;
    progressMeasure?: number;
    suspendData?: string;
    lessonLocation?: string;
    sessionTime?: number;
    totalTime?: number;
  };

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { device: 'mobile', browser: 'chrome' },
  })
  @IsOptional()
  @IsObject()
  metadata?: any;

  @ApiPropertyOptional({
    description: 'Force recalculation of course progress',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  recalculateCourseProgress?: boolean;
}
