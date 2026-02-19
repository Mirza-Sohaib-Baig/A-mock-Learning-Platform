import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
  IsObject,
  ValidateIf,
  IsArray,
  ArrayMinSize,
  IsIn,
} from 'class-validator';
import {
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../../question-library/entities/question-library.entity';

export class CreateQuestionDto {
  @ApiProperty({
    description: 'Question text',
    example: 'What is the correct way to declare a variable in JavaScript?',
  })
  @IsString()
  @IsNotEmpty()
  questionText: string;

  @ApiProperty({
    description: 'Type of question',
    example: 'multiple_choice',
  })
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

  @ApiProperty({
    description: 'Difficulty level of the question',
    example: 'medium',
    default: 'medium',
  })
  @IsString()
  @IsIn(['easy', 'medium', 'hard'])
  @IsOptional()
  difficultyLevel?: string;

  @ApiProperty({
    description: 'Category of the question',
    example: 'science',
    default: 'general',
  })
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
  @IsOptional()
  category?: string;

  @ApiProperty({
    description: 'Order of the question in the exam',
    example: 1,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  order: number;

  @ApiProperty({
    description: 'Points for this question',
    example: 5,
    minimum: 1,
    default: 1,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  points?: number;

  @ApiProperty({
    description:
      'Question options. For ranking questions, use a variable number of options (e.g. 2 for True/False, 3–5+ for multi-option). Keys are typically A, B, C, D, … and values are the option text.',
    example: {
      A: 'var x = 5;',
      B: 'let x = 5;',
      C: 'const x = 5;',
      D: 'All of the above',
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  options?: any;

  @ApiProperty({
    description:
      'Correct answer data - can be single answer or array for multiple choice',
    example: {
      answer: 'B',
      explanation: 'let is the modern way to declare variables',
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  correctAnswer?: {
    answer: string | string[];
    explanation?: string;
  };

  @ApiProperty({
    description: 'Explanation for the correct answer',
    example: 'let is the modern ES6 way to declare variables with block scope.',
    required: false,
  })
  @IsString()
  @IsOptional()
  explanation?: string;

  @ApiProperty({
    description: 'Whether this question is required',
    example: true,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;
}
