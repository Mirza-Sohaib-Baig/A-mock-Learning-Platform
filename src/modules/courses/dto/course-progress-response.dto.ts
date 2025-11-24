import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  IsDate,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum CompletionStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export class FileProgressDto {
  @ApiProperty({ description: 'File path within the lesson' })
  @IsString()
  filePath: string;

  @ApiProperty({ description: 'File title' })
  @IsString()
  fileTitle: string;

  @ApiProperty({ description: 'File type (video, lecture, quiz, etc.)' })
  @IsString()
  fileType: string;

  @ApiProperty({
    description: 'File completion status',
    enum: CompletionStatus,
  })
  @IsEnum(CompletionStatus)
  completionStatus: CompletionStatus;

  @ApiProperty({
    description: 'File progress percentage (0-100)',
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  progressPercentage: number;

  @ApiProperty({
    description: 'Time spent on file in seconds',
    minimum: 0,
  })
  @IsNumber()
  timeSpent: number;

  @ApiProperty({
    description: 'When file was last accessed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  lastAccessed?: Date | null;

  @ApiProperty({
    description: 'Whether the file is completed',
    required: false,
  })
  @IsOptional()
  completed?: boolean;

  @ApiProperty({
    description: 'Score achieved on file (if applicable)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  score?: number;

  @ApiProperty({
    description: 'Whether the file was passed (if applicable)',
    required: false,
  })
  @IsOptional()
  passed?: boolean;
}

export class LessonProgressDto {
  @ApiProperty({ description: 'Lesson slug identifier' })
  @IsString()
  lessonSlug: string;

  @ApiProperty({ description: 'Lesson title' })
  @IsString()
  lessonTitle: string;

  @ApiProperty({ description: 'Module slug this lesson belongs to' })
  @IsString()
  moduleSlug: string;

  @ApiProperty({
    description: 'Lesson completion status',
    enum: CompletionStatus,
  })
  @IsEnum(CompletionStatus)
  completionStatus: CompletionStatus;

  @ApiProperty({
    description: 'Progress percentage (0-100)',
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  progressPercentage: number;

  @ApiProperty({
    description: 'Time spent on lesson in seconds',
    minimum: 0,
  })
  @IsNumber()
  timeSpent: number;

  @ApiProperty({
    description: 'When lesson was first accessed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  firstAccessed?: Date | null;

  @ApiProperty({
    description: 'When lesson was last accessed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  lastAccessed?: Date | null;

  @ApiProperty({
    description: 'When lesson was completed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  completedAt?: Date | null;

  @ApiProperty({
    description: 'Score achieved (if applicable)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  score?: number;

  @ApiProperty({
    description: 'Whether the lesson was passed',
    required: false,
  })
  @IsOptional()
  passed?: boolean;

  @ApiProperty({
    description: 'Files within this lesson and their progress',
    type: [FileProgressDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FileProgressDto)
  files?: FileProgressDto[];
}

export class ModuleProgressDto {
  @ApiProperty({ description: 'Module slug identifier' })
  @IsString()
  moduleSlug: string;

  @ApiProperty({ description: 'Module title' })
  @IsString()
  moduleTitle: string;

  @ApiProperty({
    description: 'Module completion status',
    enum: CompletionStatus,
  })
  @IsEnum(CompletionStatus)
  completionStatus: CompletionStatus;

  @ApiProperty({
    description: 'Module progress percentage (0-100)',
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  progressPercentage: number;

  @ApiProperty({ description: 'Total lessons in this module' })
  @IsNumber()
  totalLessons: number;

  @ApiProperty({ description: 'Number of completed lessons' })
  @IsNumber()
  completedLessons: number;

  @ApiProperty({ description: 'Number of lessons in progress' })
  @IsNumber()
  inProgressLessons: number;

  @ApiProperty({ description: 'Number of lessons not started' })
  @IsNumber()
  notStartedLessons: number;

  @ApiProperty({
    description: 'Total time spent on module in seconds',
    minimum: 0,
  })
  @IsNumber()
  timeSpent: number;

  @ApiProperty({
    description: 'Lessons in this module',
    type: [LessonProgressDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LessonProgressDto)
  lessons: LessonProgressDto[];
}

export class CourseProgressSummaryDto {
  @ApiProperty({ description: 'Course ID' })
  @IsString()
  courseId: string;

  @ApiProperty({ description: 'User ID' })
  @IsString()
  userId: string;

  @ApiProperty({ description: 'Course title' })
  @IsString()
  courseTitle: string;

  @ApiProperty({
    description: 'Overall course completion status',
    enum: CompletionStatus,
  })
  @IsEnum(CompletionStatus)
  overallCompletionStatus: CompletionStatus;

  @ApiProperty({
    description: 'Overall progress percentage (0-100)',
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  overallProgressPercentage: number;

  @ApiProperty({ description: 'Total modules in course' })
  @IsNumber()
  totalModules: number;

  @ApiProperty({ description: 'Total lessons in course' })
  @IsNumber()
  totalLessons: number;

  @ApiProperty({ description: 'Number of completed modules' })
  @IsNumber()
  completedModules: number;

  @ApiProperty({ description: 'Number of completed lessons' })
  @IsNumber()
  completedLessons: number;

  @ApiProperty({ description: 'Number of lessons in progress' })
  @IsNumber()
  inProgressLessons: number;

  @ApiProperty({ description: 'Number of lessons not started' })
  @IsNumber()
  notStartedLessons: number;

  @ApiProperty({
    description: 'Total time spent on course in seconds',
    minimum: 0,
  })
  @IsNumber()
  totalTimeSpent: number;

  @ApiProperty({
    description: 'Estimated total course time in seconds',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  estimatedTotalTime?: number;

  @ApiProperty({
    description: 'When course was first accessed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  firstAccessed?: Date | null;

  @ApiProperty({
    description: 'Whether course requires pre-assessment',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  preAssessmentRequired?: boolean;

  @ApiProperty({
    description: 'Whether user has completed pre-assessment',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  preAssessmentCompleted?: boolean;

  @ApiProperty({
    description: 'Pre-assessment exam ID if exists',
    required: false,
  })
  @IsOptional()
  @IsString()
  preAssessmentExamId?: string;

  @ApiProperty({
    description: 'Whether course requires post-assessment',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  postAssessmentRequired?: boolean;

  @ApiProperty({
    description: 'Whether user has completed post-assessment',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  postAssessmentCompleted?: boolean;

  @ApiProperty({
    description: 'Post-assessment exam ID if exists',
    required: false,
  })
  @IsOptional()
  @IsString()
  postAssessmentExamId?: string;

  @ApiProperty({
    description: 'When course was last accessed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  lastAccessed?: Date | null;

  @ApiProperty({
    description: 'When course was completed',
    required: false,
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  completedAt?: Date | null;

  @ApiProperty({
    description: 'Current lesson slug the user is viewing',
    required: false,
  })
  @IsOptional()
  @IsString()
  currentLessonSlug?: string | null;

  @ApiProperty({
    description: 'Current module slug the user is viewing',
    required: false,
  })
  @IsOptional()
  @IsString()
  currentModuleSlug?: string | null;

  @ApiProperty({
    description: 'Current file path the user was last viewing',
    required: false,
  })
  @IsOptional()
  @IsString()
  currentFilePath?: string | null;

  @ApiProperty({
    description: 'Modules with their progress details',
    type: [ModuleProgressDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModuleProgressDto)
  modules: ModuleProgressDto[];
}

export class CourseProgressResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({
    description: 'Course progress data',
    type: CourseProgressSummaryDto,
  })
  @ValidateNested()
  @Type(() => CourseProgressSummaryDto)
  data: CourseProgressSummaryDto;
}
