import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class CreateAssessmentDto {
  @ApiProperty({
    description: 'Assessment title',
    example: 'Introduction to Marketing Basics',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Assessment description',
    example: 'Answer all questions carefully.',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Assessment instructions',
    example: 'Short quiz to test fundamental marketing concepts.',
    required: false,
  })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiProperty({
    description: 'Assessment overview (RQ model description)',
    example: 'The RQ model describes 8 key domains of resilience...',
    required: false,
  })
  @IsString()
  @IsOptional()
  overview?: string;

  @ApiProperty({
    description: 'Course ID this assessment belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  courseId?: string;

  @ApiProperty({
    description:
      'Organization ID (required for super admin, auto-assigned for regular users)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;
}
