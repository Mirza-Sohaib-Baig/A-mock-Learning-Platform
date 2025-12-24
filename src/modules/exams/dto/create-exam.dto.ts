import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsUUID,
  IsOptional,
  IsDateString,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';
import { ExamCategory, ExamSubtype } from '../entities/exam.entity';

export class CreateExamDto {
  @ApiProperty({
    description: 'Exam title',
    example: 'Introduction to JavaScript Quiz',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Exam description',
    example: 'This quiz covers the basics of JavaScript programming',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description:
      'Category of exam (practicum, proctored, practice_assignment, pre_assessment, post_assessment). Pre/Post assessments do not require a subtype.',
    enum: ExamCategory,
    example: ExamCategory.PRACTICUM,
    required: false,
  })
  @IsEnum(ExamCategory)
  @IsOptional()
  examCategory?: ExamCategory;

  @ApiProperty({
    description:
      'Subtype of exam (final, midterm, quiz, assignment, practical, project, homework). Required for practicum, proctored, and practice_assignment categories. Not used for pre_assessment or post_assessment.',
    enum: ExamSubtype,
    example: ExamSubtype.FINAL,
    required: false,
  })
  @IsEnum(ExamSubtype)
  @IsOptional()
  examSubtype?: ExamSubtype | null;

  @ApiProperty({
    description: 'Maximum number of attempts allowed',
    example: 3,
    minimum: 1,
    required: false,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  maxAttempts?: number;

  @ApiProperty({
    description: 'Course ID this exam belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Passing score percentage',
    example: 70.0,
    minimum: 0,
    maximum: 100,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  passingScore?: number;

  @ApiProperty({
    description: 'Exam duration in minutes',
    example: 60,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  duration: number;

  @ApiProperty({
    description: 'Total exam score (for practicum exams)',
    example: 100,
    minimum: 1,
    required: false,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  examScore?: number;

  @ApiProperty({
    description: 'Exam date and time',
    example: '2024-02-15T10:00:00Z',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  examDate?: string;

  @ApiProperty({
    description: 'Exam instructions for students',
    example: 'Please read all questions carefully before answering.',
    required: false,
  })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiProperty({
    description:
      'Organization ID (required for super admin, auto-assigned for regular users)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;
}
