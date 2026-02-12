import {
  IsOptional,
  IsString,
  IsUUID,
  IsNumber,
  IsObject,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CreateScheduledCourseDto } from './create-scheduled-course.dto';

/** Parse multipart form string values (multipart sends all fields as strings) */
function parseJsonOrReturn(value: unknown): unknown {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (trimmed === '') return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function parseNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string') {
    const n = Number(value);
    return Number.isNaN(n) ? undefined : n;
  }
  return undefined;
}

export class UpdateCourseDto {
  @ApiProperty({
    example: 'Introduction to Programming',
    description: 'Course title',
    required: false,
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({
    example: 'Learn the basics of programming',
    description: 'Course description',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 'https://bucket.example.com/course-materials',
    description: 'Course bucket URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  bucketUrl?: string;

  @ApiProperty({
    example: 'Online',
    description: 'Course delivery mode',
    required: false,
  })
  @IsOptional()
  @IsString()
  deliveryMode?: string;

  @ApiProperty({
    example: 'https://github.com/user/repo',
    description: 'GitHub repository URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  githubRepoUrl?: string;

  @ApiProperty({
    example: 'https://example.com/course-image.jpg',
    description: 'Course image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: 120,
    description: 'Course duration in minutes',
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseNumber(value))
  @IsNumber()
  duration?: number;

  @ApiProperty({
    example: 'Beginner',
    description: 'Course level',
    required: false,
  })
  @IsOptional()
  @IsString()
  level?: string;

  @ApiProperty({
    example: 'English',
    description: 'Course language',
    required: false,
  })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Instructor user ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Organization ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiProperty({
    example: ['uuid1', 'uuid2'],
    description:
      'Array of student user IDs to enroll in the course (supports both "students" and "studentIds" field names)',
    required: false,
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonOrReturn(value))
  @IsArray()
  @IsUUID('4', { each: true })
  studentIds?: string[];

  @ApiProperty({
    example: ['uuid1', 'uuid2'],
    description:
      'Array of student user IDs to enroll in the course (legacy field name - same as studentIds)',
    required: false,
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonOrReturn(value))
  @IsArray()
  @IsUUID('4', { each: true })
  students?: string[];

  @ApiProperty({
    example: ['uuid1', 'uuid2'],
    description:
      'Array of coach user IDs to assign to the course (supports both "coaches" and "coachIds" field names)',
    required: false,
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonOrReturn(value))
  @IsArray()
  @IsUUID('4', { each: true })
  coachIds?: string[];

  @ApiProperty({
    example: ['uuid1', 'uuid2'],
    description:
      'Array of coach user IDs to assign to the course (legacy field name - same as coachIds)',
    required: false,
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonOrReturn(value))
  @IsArray()
  @IsUUID('4', { each: true })
  coaches?: string[];

  @ApiProperty({
    example: {
      course_id: 'abc123',
      title: 'Intro to JavaScript',
      modules: [
        {
          order: 1,
          title: 'JS Basics',
          slug: 'module-1-js-basics',
          lessons: [
            {
              order: 1,
              title: 'JavaScript Overview',
              slug: 'lesson-1-js-overview',
              files: [
                {
                  order: 1,
                  title: 'Lecture: JS Overview',
                  type: 'lecture',
                  path: 'module-1/lesson-1/01-lecture.html',
                },
                {
                  order: 2,
                  title: 'Assignment 1',
                  type: 'assignment',
                  path: 'module-1/lesson-1/assignment-1.json',
                },
              ],
            },
          ],
        },
      ],
    },
    description:
      'Course structure manifest in JSON format. Assignment files should have totalMarks and each requirement should have marks that sum to totalMarks.',
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonOrReturn(value))
  @IsObject()
  manifest?: any;

  @ApiProperty({
    example: false,
    description: 'Whether this is an instructor-led course',
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value === 'true';
    return value;
  })
  @IsBoolean()
  isInstructorLed?: boolean;

  @ApiProperty({
    description: 'Scheduled course data for instructor-led courses',
    required: false,
    type: CreateScheduledCourseDto,
  })
  @IsOptional()
  @IsObject()
  scheduledCourseData?: CreateScheduledCourseDto;
}
