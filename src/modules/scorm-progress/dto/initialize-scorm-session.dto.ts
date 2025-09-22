import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ScormCompletionStatus,
  ScormSuccessStatus,
} from '../entities/scorm-session.entity';

export class InitializeScormSessionDto {
  @ApiProperty({
    description: 'Course ID for the SCORM session',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  courseId: string;

  @ApiProperty({
    description: 'SCO (Sharable Content Object) identifier',
    example: 'sco_lesson_1',
  })
  @IsString()
  scoId: string;

  @ApiPropertyOptional({
    description: 'Lesson slug identifier',
    example: 'lesson-1-js-overview',
  })
  @IsOptional()
  @IsString()
  lessonSlug?: string;

  @ApiPropertyOptional({
    description: 'Module slug identifier',
    example: 'module-1-javascript-basics',
  })
  @IsOptional()
  @IsString()
  moduleSlug?: string;

  @ApiPropertyOptional({
    description: 'Initial completion status',
    enum: ScormCompletionStatus,
    default: ScormCompletionStatus.NOT_ATTEMPTED,
  })
  @IsOptional()
  @IsEnum(ScormCompletionStatus)
  completionStatus?: ScormCompletionStatus;

  @ApiPropertyOptional({
    description: 'Initial success status',
    enum: ScormSuccessStatus,
    default: ScormSuccessStatus.UNKNOWN,
  })
  @IsOptional()
  @IsEnum(ScormSuccessStatus)
  successStatus?: ScormSuccessStatus;

  @ApiPropertyOptional({
    description: 'Initial progress measure (0-1)',
    example: 0,
    minimum: 0,
    maximum: 1,
  })
  @IsOptional()
  @IsNumber()
  progressMeasure?: number;

  @ApiPropertyOptional({
    description: 'Initial lesson location/bookmark',
    example: 'page_1',
  })
  @IsOptional()
  @IsString()
  lessonLocation?: string;

  @ApiPropertyOptional({
    description: 'Initial suspend data for resuming session',
    example: '{"currentPage": 1, "completedSections": []}',
  })
  @IsOptional()
  @IsString()
  suspendData?: string;

  @ApiPropertyOptional({
    description: 'Lesson mode (normal, browse, review)',
    example: 'normal',
    default: 'normal',
  })
  @IsOptional()
  @IsString()
  lessonMode?: string;

  @ApiPropertyOptional({
    description: 'Credit mode (credit, no-credit)',
    example: 'credit',
    default: 'credit',
  })
  @IsOptional()
  @IsString()
  credit?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata for the session',
    example: {
      userAgent: 'Mozilla/5.0...',
      screenResolution: '1920x1080',
      timeZone: 'America/New_York',
    },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
