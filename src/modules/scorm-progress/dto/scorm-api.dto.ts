import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
  IsBoolean,
  IsArray,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ScormCompletionStatus,
  ScormSuccessStatus,
} from '../entities/scorm-session.entity';

/**
 * SCORM API Request DTOs
 */

export class ScormApiRequestDto {
  @ApiProperty({
    description: 'SCORM API method name',
    example: 'LMSInitialize',
    enum: [
      'LMSInitialize',
      'LMSFinish',
      'LMSGetValue',
      'LMSSetValue',
      'LMSCommit',
      'LMSGetLastError',
      'LMSGetErrorString',
      'LMSGetDiagnostic',
    ],
  })
  @IsString()
  method: string;

  @ApiPropertyOptional({
    description: 'Parameter for the SCORM API method',
    example: 'cmi.core.lesson_status',
  })
  @IsOptional()
  @IsString()
  parameter?: string;

  @ApiPropertyOptional({
    description: 'Value for the SCORM API method',
    example: 'completed',
  })
  @IsOptional()
  @IsString()
  value?: string;

  @ApiPropertyOptional({
    description: 'Course ID for the SCORM session',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional({
    description: 'SCO ID for the SCORM session',
    example: 'sco_lesson_1',
  })
  @IsOptional()
  @IsString()
  scoId?: string;

  @ApiPropertyOptional({
    description: 'Lesson slug for the SCORM session',
    example: 'lesson-1-js-overview',
  })
  @IsOptional()
  @IsString()
  lessonSlug?: string;

  @ApiPropertyOptional({
    description: 'Module slug for the SCORM session',
    example: 'module-1-javascript-basics',
  })
  @IsOptional()
  @IsString()
  moduleSlug?: string;

  @ApiPropertyOptional({
    description: 'Session ID for existing SCORM session',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata for the request',
    example: { userId: 'user-123', userAgent: 'Mozilla/5.0...' },
  })
  @IsOptional()
  @IsObject()
  metadata?: {
    userId?: string;
    userAgent?: string;
    ipAddress?: string;
    [key: string]: any;
  };
}

export class ScormApiResponseDto {
  @ApiProperty({
    description: 'SCORM API response code',
    example: 'true',
  })
  result: string;

  @ApiPropertyOptional({
    description: 'Error code if any',
    example: '0',
  })
  errorCode?: string;

  @ApiPropertyOptional({
    description: 'Error string if any',
    example: '',
  })
  errorString?: string;

  @ApiPropertyOptional({
    description: 'Diagnostic information',
    example: '',
  })
  diagnostic?: string;

  @ApiPropertyOptional({
    description: 'Return value for GetValue operations',
    example: 'completed',
  })
  value?: string;

  @ApiPropertyOptional({
    description: 'Session information',
    example: {
      sessionId: '550e8400-e29b-41d4-a716-446655440001',
      courseId: '550e8400-e29b-41d4-a716-446655440000',
      scoId: 'sco_lesson_1',
    },
  })
  sessionInfo?: any;
}

/**
 * SCORM CMI Data Model DTOs
 */

export class ScormCmiCoreDto {
  @ApiPropertyOptional({
    description: 'Student ID',
    example: 'student_123',
  })
  @IsOptional()
  @IsString()
  student_id?: string;

  @ApiPropertyOptional({
    description: 'Student name',
    example: 'John Doe',
  })
  @IsOptional()
  @IsString()
  student_name?: string;

  @ApiPropertyOptional({
    description: 'Lesson location',
    example: 'page_5',
  })
  @IsOptional()
  @IsString()
  lesson_location?: string;

  @ApiPropertyOptional({
    description: 'Credit mode',
    example: 'credit',
    enum: ['credit', 'no-credit'],
  })
  @IsOptional()
  @IsString()
  credit?: string;

  @ApiPropertyOptional({
    description: 'Lesson status',
    example: 'completed',
    enum: [
      'passed',
      'completed',
      'failed',
      'incomplete',
      'browsed',
      'not attempted',
    ],
  })
  @IsOptional()
  @IsString()
  lesson_status?: string;

  @ApiPropertyOptional({
    description: 'Entry mode',
    example: 'ab-initio',
    enum: ['ab-initio', 'resume'],
  })
  @IsOptional()
  @IsString()
  entry?: string;

  @ApiPropertyOptional({
    description: 'Score raw',
    example: 85,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  score_raw?: number;

  @ApiPropertyOptional({
    description: 'Score max',
    example: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  score_max?: number;

  @ApiPropertyOptional({
    description: 'Score min',
    example: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  score_min?: number;

  @ApiPropertyOptional({
    description: 'Total time',
    example: 'PT1H30M',
  })
  @IsOptional()
  @IsString()
  total_time?: string;

  @ApiPropertyOptional({
    description: 'Lesson mode',
    example: 'normal',
    enum: ['normal', 'browse', 'review'],
  })
  @IsOptional()
  @IsString()
  lesson_mode?: string;

  @ApiPropertyOptional({
    description: 'Exit mode',
    example: 'time-out',
    enum: ['time-out', 'suspend', 'logout', ''],
  })
  @IsOptional()
  @IsString()
  exit?: string;

  @ApiPropertyOptional({
    description: 'Session time',
    example: 'PT15M',
  })
  @IsOptional()
  @IsString()
  session_time?: string;

  @ApiPropertyOptional({
    description: 'Suspend data',
    example: '{"currentPage": 5, "completedSections": ["intro", "section1"]}',
  })
  @IsOptional()
  @IsString()
  suspend_data?: string;

  @ApiPropertyOptional({
    description: 'Launch data',
    example: '{"launchUrl": "lesson1.html", "parameters": ""}',
  })
  @IsOptional()
  @IsString()
  launch_data?: string;

  @ApiPropertyOptional({
    description: 'Comments',
    example: 'Good lesson, learned a lot',
  })
  @IsOptional()
  @IsString()
  comments?: string;

  @ApiPropertyOptional({
    description: 'Comments from LMS',
    example: 'Keep up the good work',
  })
  @IsOptional()
  @IsString()
  comments_from_lms?: string;
}

export class ScormCmiStudentDataDto {
  @ApiPropertyOptional({
    description: 'Mastery score',
    example: 80,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  mastery_score?: number;

  @ApiPropertyOptional({
    description: 'Max time allowed',
    example: 'PT2H',
  })
  @IsOptional()
  @IsString()
  max_time_allowed?: string;

  @ApiPropertyOptional({
    description: 'Time limit action',
    example: 'exit,message',
    enum: [
      'exit,message',
      'exit,no message',
      'continue,message',
      'continue,no message',
    ],
  })
  @IsOptional()
  @IsString()
  time_limit_action?: string;
}

export class ScormCmiStudentPreferenceDto {
  @ApiPropertyOptional({
    description: 'Audio level',
    example: 0.8,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  audio?: number;

  @ApiPropertyOptional({
    description: 'Language',
    example: 'en-US',
  })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({
    description: 'Delivery speed',
    example: 1.0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  delivery_speed?: number;

  @ApiPropertyOptional({
    description: 'Audio captioning',
    example: 'caption',
    enum: ['caption', 'no-caption'],
  })
  @IsOptional()
  @IsString()
  audio_captioning?: string;
}

export class ScormCmiInteractionsDto {
  @ApiPropertyOptional({
    description: 'Number of interactions',
    example: 3,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  _count?: number;

  @ApiPropertyOptional({
    description: 'Interaction data',
    example: [
      {
        id: 'int_1',
        type: 'choice',
        learner_response: 'A',
        result: 'correct',
        latency: 'PT30S',
        timestamp: '2023-12-01T10:00:00Z',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  interactions?: any[];
}

export class ScormCmiObjectivesDto {
  @ApiPropertyOptional({
    description: 'Number of objectives',
    example: 2,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  _count?: number;

  @ApiPropertyOptional({
    description: 'Objective data',
    example: [
      {
        id: 'obj_1',
        score_raw: 90,
        score_max: 100,
        score_min: 0,
        status: 'passed',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  objectives?: any[];
}

export class ScormCmiDataDto {
  @ApiPropertyOptional({
    description: 'Core CMI data',
    type: ScormCmiCoreDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScormCmiCoreDto)
  core?: ScormCmiCoreDto;

  @ApiPropertyOptional({
    description: 'Student data',
    type: ScormCmiStudentDataDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScormCmiStudentDataDto)
  student_data?: ScormCmiStudentDataDto;

  @ApiPropertyOptional({
    description: 'Student preferences',
    type: ScormCmiStudentPreferenceDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScormCmiStudentPreferenceDto)
  student_preference?: ScormCmiStudentPreferenceDto;

  @ApiPropertyOptional({
    description: 'Interactions data',
    type: ScormCmiInteractionsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScormCmiInteractionsDto)
  interactions?: ScormCmiInteractionsDto;

  @ApiPropertyOptional({
    description: 'Objectives data',
    type: ScormCmiObjectivesDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScormCmiObjectivesDto)
  objectives?: ScormCmiObjectivesDto;
}

/**
 * SCORM API Error Codes
 */
export enum ScormErrorCode {
  NO_ERROR = '0',
  GENERAL_EXCEPTION = '101',
  INVALID_ARGUMENT_ERROR = '201',
  ELEMENT_CANNOT_HAVE_CHILDREN = '202',
  ELEMENT_NOT_AN_ARRAY_CANNOT_HAVE_COUNT = '203',
  NOT_INITIALIZED = '301',
  NOT_IMPLEMENTED = '401',
  INVALID_SET_VALUE_ELEMENT_IS_A_KEYWORD = '402',
  ELEMENT_IS_READ_ONLY = '403',
  ELEMENT_IS_WRITE_ONLY = '404',
  INCORRECT_DATA_TYPE = '405',
}

/**
 * SCORM API Error Messages
 */
export const ScormErrorMessages = {
  [ScormErrorCode.NO_ERROR]: '',
  [ScormErrorCode.GENERAL_EXCEPTION]: 'General Exception',
  [ScormErrorCode.INVALID_ARGUMENT_ERROR]: 'Invalid argument error',
  [ScormErrorCode.ELEMENT_CANNOT_HAVE_CHILDREN]: 'Element cannot have children',
  [ScormErrorCode.ELEMENT_NOT_AN_ARRAY_CANNOT_HAVE_COUNT]:
    'Element not an array - cannot have count',
  [ScormErrorCode.NOT_INITIALIZED]: 'Not initialized',
  [ScormErrorCode.NOT_IMPLEMENTED]: 'Not implemented',
  [ScormErrorCode.INVALID_SET_VALUE_ELEMENT_IS_A_KEYWORD]:
    'Invalid set value, element is a keyword',
  [ScormErrorCode.ELEMENT_IS_READ_ONLY]: 'Element is read only',
  [ScormErrorCode.ELEMENT_IS_WRITE_ONLY]: 'Element is write only',
  [ScormErrorCode.INCORRECT_DATA_TYPE]: 'Incorrect Data Type',
};
