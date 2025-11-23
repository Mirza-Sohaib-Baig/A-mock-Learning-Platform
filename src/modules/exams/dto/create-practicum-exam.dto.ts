import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsUUID,
  IsOptional,
  IsDateString,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { ExamCategory } from '../entities/exam.entity';

export class CreatePracticumExamDto {
  @ApiProperty({
    description: 'Exam title',
    example: 'Build a Functional Tic Tac Toe Game Engine',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Course ID this exam belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Exam duration in minutes',
    example: 30,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  duration: number;

  @ApiProperty({
    description: 'Category of exam (always practicum)',
    enum: ExamCategory,
    example: ExamCategory.PRACTICUM,
  })
  @IsEnum(ExamCategory)
  examCategory: ExamCategory = ExamCategory.PRACTICUM;

  @ApiProperty({
    description: 'Maximum score for the exam',
    example: 20,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  examScore: number;

  @ApiProperty({
    description: 'Passing score percentage',
    example: 70,
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  passingScore: number;

  @ApiProperty({
    description: 'Exam date and time',
    example: '2024-02-15T10:00:00Z',
  })
  @IsDateString()
  examDate: string;

  @ApiProperty({
    description: 'Maximum number of attempts (-1 for unlimited)',
    example: -1,
  })
  @IsNumber()
  maxAttempts: number;

  @ApiProperty({
    description: 'Exam instructions for students',
    example: 'Complete the programming challenge within the time limit',
    required: false,
  })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiProperty({
    description: 'Exam description',
    example: 'This practicum tests your ability to implement game logic',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;
}
