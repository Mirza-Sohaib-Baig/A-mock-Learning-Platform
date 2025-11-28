import {
  IsArray,
  IsUUID,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ExamAssignmentDto {
  @ApiProperty({
    description: 'Exam ID to assign',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4')
  examId: string;

  @ApiPropertyOptional({
    description:
      'Specific timeslot ID to assign (optional - if not provided, will assign to first available timeslot)',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsOptional()
  @IsUUID('4')
  timeslotId?: string;

  @ApiPropertyOptional({
    description: 'Assignment notes or special instructions',
    example: 'Priority assignment for advanced students',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkAssignExamsDto {
  @ApiProperty({
    description: 'Array of student IDs to assign exams to',
    type: [String],
    example: [
      '123e4567-e89b-12d3-a456-426614174000',
      '123e4567-e89b-12d3-a456-426614174001',
    ],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  studentIds: string[];

  @ApiProperty({
    description: 'Array of exams to assign to students',
    type: [ExamAssignmentDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamAssignmentDto)
  exams: ExamAssignmentDto[];

  @ApiPropertyOptional({
    description:
      'Course ID context (optional - for validation that students are enrolled)',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsOptional()
  @IsUUID('4')
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Assignment notes for all assignments',
    example: 'Bulk assignment for midterm exams',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AssignStudentsToExamDto {
  @ApiProperty({
    description: 'Exam ID to assign students to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4')
  examId: string;

  @ApiProperty({
    description: 'Array of student IDs to assign to this exam',
    type: [String],
    example: [
      '123e4567-e89b-12d3-a456-426614174000',
      '123e4567-e89b-12d3-a456-426614174001',
    ],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  studentIds: string[];

  @ApiPropertyOptional({
    description:
      'Specific timeslot ID to assign (optional - if not provided, will assign to first available timeslot)',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsOptional()
  @IsUUID('4')
  timeslotId?: string;

  @ApiPropertyOptional({
    description:
      'Course ID context (optional - for validation that students are enrolled)',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsOptional()
  @IsUUID('4')
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Assignment notes',
    example: 'Midterm exam assignment for advanced students',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AssignExamsToStudentDto {
  @ApiProperty({
    description: 'Student ID to assign exams to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4')
  studentId: string;

  @ApiProperty({
    description: 'Array of exams to assign to this student',
    type: [ExamAssignmentDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamAssignmentDto)
  exams: ExamAssignmentDto[];

  @ApiPropertyOptional({
    description:
      'Course ID context (optional - for validation that student is enrolled)',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsOptional()
  @IsUUID('4')
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Assignment notes',
    example: 'Multiple exam assignment for comprehensive assessment',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkAssignmentResponseDto {
  @ApiProperty({ description: 'Total number of assignments created' })
  totalAssignments: number;

  @ApiProperty({ description: 'Number of successful assignments' })
  successfulAssignments: number;

  @ApiProperty({ description: 'Number of failed assignments' })
  failedAssignments: number;

  @ApiProperty({ description: 'Array of successful assignment details' })
  successful: Array<{
    studentId: string;
    examId: string;
    timeslotId: string;
    bookingId: string;
  }>;

  @ApiProperty({
    description: 'Array of failed assignment details with error messages',
  })
  failed: Array<{
    studentId: string;
    examId: string;
    error: string;
  }>;
}
