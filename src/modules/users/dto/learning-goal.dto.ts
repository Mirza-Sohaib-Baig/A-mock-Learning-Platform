import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  Min,
  Max,
  IsDateString,
} from 'class-validator';

export class CreateLearningGoalDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercentage?: number;

  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateLearningGoalDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercentage?: number;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;

  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class LearningGoalResponseDto {
  id: string;
  title: string;
  description?: string;
  progressPercentage: number;
  isCompleted: boolean;
  targetDate?: Date;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}
