import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsNumber,
  IsInt,
  Min,
  Max,
  ValidateIf,
  IsDate,
} from 'class-validator';
import {
  EmploymentType,
  WorkMode,
} from '../entities/employment-history.entity';

export class CreateEmploymentHistoryDto {
  @IsString()
  jobTitle: string;

  @IsString()
  companyName: string;

  @IsEnum(EmploymentType)
  employmentType: EmploymentType;

  @IsEnum(WorkMode)
  workMode: WorkMode;

  @IsDateString()
  startDate: string;

  @ValidateIf((o) => !o.isCurrent)
  @IsOptional()
  @IsDateString()
  endDate?: string | null;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  salary?: number;

  @IsOptional()
  @IsString()
  salaryCurrency?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  responsibilities?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;
}

export class UpdateEmploymentHistoryDto {
  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @IsOptional()
  @IsEnum(WorkMode)
  workMode?: WorkMode;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @ValidateIf((o) => !o.isCurrent)
  @IsDateString()
  endDate?: string | null;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  salary?: number;

  @IsOptional()
  @IsString()
  salaryCurrency?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  responsibilities?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;
}

export class EmploymentHistoryResponseDto {
  id: string;
  jobTitle: string;
  companyName: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  location?: string;
  salary?: number;
  salaryCurrency?: string;
  description?: string;
  responsibilities?: string;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;

  // Computed fields for UI display
  duration?: string; // e.g., "From Jan 2023 - Present (11 Months)"
  employmentTypeDisplay?: string; // e.g., "Full Time - Remote"
}
