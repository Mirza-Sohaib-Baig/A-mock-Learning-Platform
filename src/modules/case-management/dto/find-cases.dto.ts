import { IsOptional, IsEnum, IsUUID, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CaseStatus } from '../entities/case.entity';

export class FindCasesDto {
  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    default: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    default: 10,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Filter by learner ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4')
  @IsOptional()
  learnerId?: string;

  @ApiPropertyOptional({
    description: 'Filter by course ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID('4')
  @IsOptional()
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: CaseStatus,
  })
  @IsEnum(CaseStatus)
  @IsOptional()
  status?: CaseStatus;

  @ApiPropertyOptional({
    description: 'Filter by flag type ID',
    example: '123e4567-e89b-12d3-a456-426614174003',
  })
  @IsUUID('4')
  @IsOptional()
  flagTypeId?: string;

  @ApiPropertyOptional({
    description: 'Filter by assigned coach ID',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsUUID('4')
  @IsOptional()
  assignedTo?: string;
}

