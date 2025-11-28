import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
  IsArray,
  Min,
  IsUUID,
} from 'class-validator';
import { QuestionType } from '../entities/profile-question.entity';

export class CreateProfileQuestionDto {
  @IsString()
  questionText: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(QuestionType)
  questionType?: QuestionType;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  weight?: number;

  @IsOptional()
  @IsString()
  category?: string;
}

export class UpdateProfileQuestionDto {
  @IsOptional()
  @IsString()
  questionText?: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(QuestionType)
  questionType?: QuestionType;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  weight?: number;

  @IsOptional()
  @IsString()
  category?: string;
}

export class ProfileQuestionResponseDto {
  id: string;
  questionText: string;
  label?: string;
  description?: string;
  questionType: QuestionType;
  options?: string[];
  isActive: boolean;
  isRequired: boolean;
  sortOrder: number;
  weight: number;
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CreateProfileQuestionAnswerDto {
  @IsUUID()
  questionId: string;

  @IsString()
  answerValue: string;

  @IsOptional()
  answerMetadata?: Record<string, any>;
}

export class UpdateProfileQuestionAnswerDto {
  @IsOptional()
  @IsString()
  answerValue?: string;

  @IsOptional()
  answerMetadata?: Record<string, any>;
}

export class ProfileQuestionAnswerResponseDto {
  id: string;
  questionId: string;
  answerValue: string;
  answerMetadata?: Record<string, any>;
  answeredAt: Date;
  updatedAt: Date;
  question?: ProfileQuestionResponseDto;
}
