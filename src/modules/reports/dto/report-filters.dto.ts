import {
    IsString,
    IsOptional,
    IsArray,
    IsEnum,
    IsDateString,
    ValidateNested,
    IsBoolean,
    IsNotEmpty,
    IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

class DateRangeDto {
    @IsDateString()
    from: string;

    @IsDateString()
    to: string;
}

class EngagementMetricsDto {
    @IsOptional()
    @IsBoolean()
    loginFrequency?: boolean;

    @IsOptional()
    @IsBoolean()
    activityHours?: boolean;
}

class EvaluationMetricsDto {
    @IsOptional()
    @IsBoolean()
    scores?: boolean;

    @IsOptional()
    @IsBoolean()
    grades?: boolean;

    @IsOptional()
    @IsBoolean()
    attempts?: boolean;
}

class EmploymentMetricsDto {
    @IsOptional()
    @IsBoolean()
    employmentStatus?: boolean;

    @IsOptional()
    @IsBoolean()
    wages?: boolean;
}

class CompletionMetricsDto {
    @IsOptional()
    @IsBoolean()
    courseCompletion?: boolean;
}

export class GenerateReportDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    userRoles?: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    statuses?: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    courseIds?: string[];

    @IsOptional()
    @ValidateNested()
    @Type(() => DateRangeDto)
    enrollmentDateRange?: DateRangeDto;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    assessmentTypes?: string[];

    @IsOptional()
    @ValidateNested()
    @Type(() => EngagementMetricsDto)
    engagementMetrics?: EngagementMetricsDto;

    @IsOptional()
    @ValidateNested()
    @Type(() => EvaluationMetricsDto)
    evaluationMetrics?: EvaluationMetricsDto;

    @IsOptional()
    @ValidateNested()
    @Type(() => EmploymentMetricsDto)
    employmentMetrics?: EmploymentMetricsDto;

    @IsOptional()
    @ValidateNested()
    @Type(() => CompletionMetricsDto)
    completionMetrics?: CompletionMetricsDto;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    organizationIds?: string[];

    @IsOptional()
    @ValidateNested()
    @Type(() => DateRangeDto)
    dateRange?: DateRangeDto;

    @IsOptional()
    @IsEnum(['table', 'chart', 'summary'])
    outputType?: string;

    @IsOptional()
    @IsIn(['learnerName', 'courseName', 'completionRate', 'enrollmentDate'])
    sortBy?: string;

    @IsOptional()
    @IsEnum(['ASC', 'DESC'])
    sortOrder?: 'ASC' | 'DESC';

    @IsOptional()
    @IsEnum(['pdf', 'excel', 'csv'])
    exportFormat?: string;
}

