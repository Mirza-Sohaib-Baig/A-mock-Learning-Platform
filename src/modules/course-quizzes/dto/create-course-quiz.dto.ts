import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsNumber,
  IsObject,
  IsEnum,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  CourseQuizType,
  CourseQuizStatus,
} from '../entities/course-quiz.entity';

export class CreateCourseQuizDto {
  @ApiProperty({
    example: 'JavaScript Fundamentals Quiz',
    description: 'Quiz title',
  })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({
    example: 'Test your knowledge of JavaScript basics',
    description: 'Quiz description',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 'quiz',
    description: 'Type of quiz',
    enum: CourseQuizType,
  })
  @IsOptional()
  @IsEnum(CourseQuizType)
  quizType?: CourseQuizType;

  @ApiProperty({
    example: 'draft',
    description: 'Quiz status',
    enum: CourseQuizStatus,
  })
  @IsOptional()
  @IsEnum(CourseQuizStatus)
  status?: CourseQuizStatus;

  @ApiProperty({
    example: 'lesson-1-js-overview',
    description: 'Lesson slug from course manifest',
  })
  @IsNotEmpty()
  @IsString()
  lessonSlug: string;

  @ApiProperty({
    example: 'module-1-js-basics',
    description: 'Module slug from course manifest',
  })
  @IsNotEmpty()
  @IsString()
  moduleSlug: string;

  @ApiProperty({
    example: 1,
    description: 'Order within the lesson',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  order?: number;

  @ApiProperty({
    example: 30,
    description: 'Time limit in minutes',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  timeLimit?: number;

  @ApiProperty({
    example: 3,
    description: 'Maximum number of attempts allowed',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  maxAttempts?: number;

  @ApiProperty({
    example: 70.0,
    description: 'Passing score percentage',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  passingScore?: number;

  @ApiProperty({
    example: 100,
    description: 'Total points for the quiz',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  totalPoints?: number;

  @ApiProperty({
    example: {
      sco_id: 'quiz_1',
      completion_threshold: 0.8,
    },
    description: 'SCORM-specific data',
    required: false,
  })
  @IsOptional()
  @IsObject()
  scormData?: any;

  @ApiProperty({
    example: {
      shuffleQuestions: true,
      showResults: true,
      allowReview: true,
    },
    description: 'Additional quiz settings',
    required: false,
  })
  @IsOptional()
  @IsObject()
  settings?: any;
}
