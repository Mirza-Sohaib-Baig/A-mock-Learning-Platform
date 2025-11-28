import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsArray,
} from 'class-validator';
import { IsUuidArray } from '../../../common/validators/uuid-array.validator';

export class UpdateAssessmentDto {
  @ApiProperty({
    description: 'Assessment title',
    example: 'Updated Marketing Basics Assessment',
    required: false,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    description: 'Assessment description',
    example: 'Updated description',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Assessment instructions',
    example: 'Updated instructions',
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
    description:
      'Organization ID to assign the assessment to (single organization - for backward compatibility)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiProperty({
    description:
      'Array of Organization IDs to assign the assessment to (multiple organizations)',
    example: [
      '550e8400-e29b-41d4-a716-446655440000',
      '5618a2d5-a977-45bd-9126-44c856e8fa4f',
    ],
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUuidArray()
  organizationIds?: string[];

  @ApiProperty({
    description: 'Whether the assessment is active',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
