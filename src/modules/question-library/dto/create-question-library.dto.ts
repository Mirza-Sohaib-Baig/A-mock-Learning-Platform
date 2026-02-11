import {
  IsString,
  IsEnum,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
  IsUUID,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../entities/question-library.entity';

export class CreateQuestionLibraryDto {
  @ApiProperty({ description: 'The question text' })
  @IsString()
  questionText: string;

  @ApiProperty({ description: 'Type of question' })
  @IsString()
  @IsIn([
    'multiple_choice',
    'true_false',
    'essay',
    'short_answer',
    'matching',
    'fill_in_the_blank',
    'numerical',
    'likert_scale',
    'ranking',
    'rating',
    'single_choice',
    'text',
    'long_text',
  ])
  questionType: string;

  @ApiPropertyOptional({ description: 'Difficulty level of the question' })
  @IsOptional()
  @IsString()
  @IsIn(['easy', 'medium', 'hard'])
  difficultyLevel?: string;

  @ApiPropertyOptional({ description: 'Category of the question' })
  @IsOptional()
  @IsString()
  @IsIn([
    'general',
    'science',
    'mathematics',
    'programming',
    'literature',
    'history',
    'geography',
    'physics',
    'chemistry',
    'biology',
    'computer_science',
    'business',
    'economics',
    'psychology',
    'sociology',
    'other',
  ])
  category?: string;

  @ApiPropertyOptional({ description: 'Points for this question' })
  @IsOptional()
  @IsNumber()
  points?: number;

  @ApiPropertyOptional({
    description:
      'Options for choice-based questions. For ranking questions, any number of options is allowed (e.g. 2 for True/False, 3–5+ for multi-option). Use object with keys A, B, C, D, E, … and option text as values.',
  })
  @IsOptional()
  @IsObject()
  options?: any;

  @ApiPropertyOptional({
    description:
      'Correct answer data - can be single answer or array for multiple choice',
    example: {
      answer: 'B',
      explanation: 'let is the modern way to declare variables',
    },
  })
  @IsOptional()
  @IsObject()
  correctAnswer?: {
    answer: string | string[];
    explanation?: string;
  };

  @ApiPropertyOptional({ description: 'Explanation for the answer' })
  @IsOptional()
  @IsString()
  explanation?: string;

  @ApiPropertyOptional({ description: 'Whether the question is required' })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiPropertyOptional({ description: 'Whether the question is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'User ID who created the question' })
  @IsOptional()
  @IsUUID()
  createdBy?: string;
}
