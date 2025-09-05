import { IsString, IsEnum, IsOptional, IsNumber, IsBoolean, IsObject, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuestionType, DifficultyLevel, QuestionCategory } from '../entities/question-library.entity';

export class CreateQuestionLibraryDto {
  @ApiProperty({ description: 'The question text' })
  @IsString()
  questionText: string;

  @ApiProperty({ enum: QuestionType, description: 'Type of question' })
  @IsEnum(QuestionType)
  questionType: QuestionType;

  @ApiPropertyOptional({ enum: DifficultyLevel, description: 'Difficulty level of the question' })
  @IsOptional()
  @IsEnum(DifficultyLevel)
  difficultyLevel?: DifficultyLevel;

  @ApiPropertyOptional({ enum: QuestionCategory, description: 'Category of the question' })
  @IsOptional()
  @IsEnum(QuestionCategory)
  category?: QuestionCategory;

  @ApiPropertyOptional({ description: 'Points for this question' })
  @IsOptional()
  @IsNumber()
  points?: number;

  @ApiPropertyOptional({ description: 'Options for multiple choice, true/false, matching questions' })
  @IsOptional()
  @IsObject()
  options?: any;

  @ApiPropertyOptional({ 
    description: 'Correct answer data - can be single answer or array for multiple choice',
    example: { answer: 'B', explanation: 'let is the modern way to declare variables' }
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
