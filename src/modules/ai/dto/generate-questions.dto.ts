import {
  IsString,
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsNotEmpty,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  ESSAY = 'essay',
  SHORT_ANSWER = 'short_answer',
  MATCHING = 'matching',
  FILL_IN_THE_BLANK = 'fill_in_the_blank',
  NUMERICAL = 'numerical',
  // Advanced question types for assessments
  LIKERT_SCALE = 'likert_scale',
  RANKING = 'ranking',
  RATING = 'rating',
  SINGLE_CHOICE = 'single_choice',
  TEXT = 'text',
  LONG_TEXT = 'long_text',
}

export enum DifficultyLevel {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum QuestionCategory {
  GENERAL = 'general',
  SCIENCE = 'science',
  MATHEMATICS = 'mathematics',
  PROGRAMMING = 'programming',
  LITERATURE = 'literature',
  HISTORY = 'history',
  GEOGRAPHY = 'geography',
  PHYSICS = 'physics',
  CHEMISTRY = 'chemistry',
  BIOLOGY = 'biology',
  COMPUTER_SCIENCE = 'computer_science',
  BUSINESS = 'business',
  ECONOMICS = 'economics',
  PSYCHOLOGY = 'psychology',
  SOCIOLOGY = 'sociology',
  OTHER = 'other',
}

export class GenerateQuestionsDto {
  @ApiProperty({
    description: 'Name of the course',
    example: 'CS101 - Introduction to Computer Science',
  })
  @IsString()
  @IsNotEmpty()
  courseName: string;

  @ApiProperty({
    description: 'Course UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsNotEmpty()
  courseId: string;

  @ApiProperty({
    description: 'Type of questions to generate',
    enum: QuestionType,
    example: QuestionType.MULTIPLE_CHOICE,
  })
  @IsEnum(QuestionType)
  @IsNotEmpty()
  questionType: QuestionType;

  @ApiProperty({
    description: 'Difficulty level of questions',
    enum: DifficultyLevel,
    example: DifficultyLevel.MEDIUM,
  })
  @IsEnum(DifficultyLevel)
  @IsNotEmpty()
  difficulty: DifficultyLevel;

  @ApiPropertyOptional({
    description: 'Category of questions',
    enum: QuestionCategory,
    example: QuestionCategory.PROGRAMMING,
  })
  @IsEnum(QuestionCategory)
  @IsOptional()
  category?: QuestionCategory;

  @ApiProperty({
    description: 'Number of questions to generate',
    minimum: 1,
    maximum: 10,
    example: 3,
  })
  @IsInt()
  @Min(1)
  @Max(10)
  @IsNotEmpty()
  numberOfQuestions: number;
}

export class QuestionSuggestionDto {
  @ApiProperty({
    description: 'The question text',
    example:
      'What is the primary purpose of CS101 - Introduction to Computer Science?',
  })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiPropertyOptional({
    description: 'Multiple choice options (for multiple choice questions)',
    example: {
      A: 'To teach basic concepts',
      B: 'To provide advanced knowledge',
      C: 'To prepare for exams',
      D: 'To develop practical skills',
    },
  })
  @IsOptional()
  options?: Record<string, string>;

  @ApiProperty({
    description:
      'Correct answer - can be single string or array for multiple choice questions',
    example: 'A',
    oneOf: [
      { type: 'string', example: 'A' },
      { type: 'array', items: { type: 'string' }, example: ['A', 'B'] },
    ],
  })
  @IsNotEmpty()
  correctAnswer: string | string[];

  @ApiProperty({
    description: 'Explanation for the correct answer',
    example: 'This course focuses on fundamental concepts and principles.',
  })
  @IsString()
  @IsNotEmpty()
  explanation: string;

  @ApiProperty({
    description: 'Difficulty level of the question',
    enum: DifficultyLevel,
    example: DifficultyLevel.EASY,
  })
  @IsEnum(DifficultyLevel)
  @IsNotEmpty()
  difficulty: DifficultyLevel;

  @ApiPropertyOptional({
    description: 'Category of the question',
    enum: QuestionCategory,
    example: QuestionCategory.GENERAL,
  })
  @IsEnum(QuestionCategory)
  @IsOptional()
  category?: QuestionCategory;
}

export class GenerateQuestionsResponseDto {
  @ApiProperty({
    description: 'Array of generated question suggestions',
    type: [QuestionSuggestionDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionSuggestionDto)
  @IsNotEmpty()
  suggestions: QuestionSuggestionDto[];

  @ApiProperty({
    description: 'Total number of questions generated',
    example: 3,
  })
  @IsInt()
  @Min(0)
  @IsNotEmpty()
  totalGenerated: number;
}
