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
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ScormCompletionStatus,
  ScormSuccessStatus,
} from '../entities/scorm-session.entity';

export class ScormInteractionDto {
  @ApiProperty({ description: 'Interaction ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Interaction type' })
  @IsString()
  type: string;

  @ApiPropertyOptional({ description: 'Learner response' })
  @IsOptional()
  @IsString()
  learnerResponse?: string;

  @ApiPropertyOptional({ description: 'Result of the interaction' })
  @IsOptional()
  @IsString()
  result?: string;

  @ApiPropertyOptional({ description: 'Timestamp of interaction' })
  @IsOptional()
  @IsString()
  timestamp?: string;

  @ApiPropertyOptional({ description: 'Latency of interaction' })
  @IsOptional()
  @IsString()
  latency?: string;
}

export class ScormObjectiveDto {
  @ApiProperty({ description: 'Objective ID' })
  @IsString()
  id: string;

  @ApiPropertyOptional({ description: 'Objective completion status' })
  @IsOptional()
  @IsEnum(ScormCompletionStatus)
  completionStatus?: ScormCompletionStatus;

  @ApiPropertyOptional({ description: 'Objective success status' })
  @IsOptional()
  @IsEnum(ScormSuccessStatus)
  successStatus?: ScormSuccessStatus;

  @ApiPropertyOptional({ description: 'Objective progress measure' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  progressMeasure?: number;

  @ApiPropertyOptional({ description: 'Objective description' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateScormProgressDto {
  @ApiProperty({
    description: 'Session ID to update',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  sessionId: string;

  @ApiPropertyOptional({
    description: 'SCORM completion status',
    enum: ScormCompletionStatus,
  })
  @IsOptional()
  @IsEnum(ScormCompletionStatus)
  completionStatus?: ScormCompletionStatus;

  @ApiPropertyOptional({
    description: 'SCORM success status',
    enum: ScormSuccessStatus,
  })
  @IsOptional()
  @IsEnum(ScormSuccessStatus)
  successStatus?: ScormSuccessStatus;

  @ApiPropertyOptional({
    description: 'Progress measure (0-1)',
    example: 0.75,
    minimum: 0,
    maximum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  progressMeasure?: number;

  @ApiPropertyOptional({
    description: 'Scaled score (-1 to 1)',
    example: 0.85,
    minimum: -1,
    maximum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(-1)
  @Max(1)
  scoreScaled?: number;

  @ApiPropertyOptional({
    description: 'Raw score',
    example: 85,
  })
  @IsOptional()
  @IsNumber()
  scoreRaw?: number;

  @ApiPropertyOptional({
    description: 'Minimum possible score',
    example: 0,
  })
  @IsOptional()
  @IsNumber()
  scoreMin?: number;

  @ApiPropertyOptional({
    description: 'Maximum possible score',
    example: 100,
  })
  @IsOptional()
  @IsNumber()
  scoreMax?: number;

  @ApiPropertyOptional({
    description: 'Session time in seconds',
    example: 1800,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sessionTime?: number;

  @ApiPropertyOptional({
    description: 'Lesson location/bookmark',
    example: 'page_10',
  })
  @IsOptional()
  @IsString()
  lessonLocation?: string;

  @ApiPropertyOptional({
    description: 'Suspend data (up to 4096KB)',
    example:
      '{"currentPage": 10, "completedSections": ["intro", "section1", "section2"]}',
  })
  @IsOptional()
  @IsString()
  suspendData?: string;

  @ApiPropertyOptional({
    description: 'Entry mode',
    example: 'resume',
  })
  @IsOptional()
  @IsString()
  entry?: string;

  @ApiPropertyOptional({
    description: 'Exit mode',
    example: 'suspend',
  })
  @IsOptional()
  @IsString()
  exit?: string;

  @ApiPropertyOptional({
    description: 'SCORM interactions',
    type: [ScormInteractionDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScormInteractionDto)
  interactions?: ScormInteractionDto[];

  @ApiPropertyOptional({
    description: 'SCORM learning objectives',
    type: [ScormObjectiveDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScormObjectiveDto)
  objectives?: ScormObjectiveDto[];

  @ApiPropertyOptional({
    description: 'Comments from learner',
    example: [
      { comment: 'This lesson was helpful', timestamp: '2023-12-01T10:00:00Z' },
    ],
  })
  @IsOptional()
  @IsArray()
  commentsFromLearner?: any[];

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { userAgent: 'Mozilla/5.0...', viewport: '1920x1080' },
  })
  @IsOptional()
  @IsObject()
  metadata?: any;

  @ApiPropertyOptional({
    description: 'Force commit to database',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  forceCommit?: boolean;
}
