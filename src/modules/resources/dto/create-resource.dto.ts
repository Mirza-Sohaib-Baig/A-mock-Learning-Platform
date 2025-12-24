import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ResourceFormat } from '../entities/resource.entity';
import { IsOptionalUUID } from '../../../common/validators/optional-uuid.validator';

export class CreateResourceDto {
  @ApiProperty({
    description: 'Resource title',
    example: 'SQL Extraction Guide',
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(255)
  title: string;

  @ApiProperty({
    description: 'Category ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptionalUUID()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({
    description: 'Resource format type',
    enum: ResourceFormat,
    example: ResourceFormat.ARTICLE,
    required: true,
  })
  @IsEnum(ResourceFormat)
  @IsNotEmpty()
  format: ResourceFormat;

  @ApiProperty({
    description: 'Related course ID (optional)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptionalUUID()
  @IsOptional()
  courseId?: string;

  @ApiProperty({
    description: 'Resource content in rich text format (markdown/HTML)',
    example:
      '# SQL Extraction\n\nThis guide covers various SQL extraction methods.\n\n## Basic SELECT\n```sql\nSELECT * FROM users;\n```',
    required: false,
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiProperty({
    description: 'Digital Ocean file key for uploaded resources',
    required: false,
    example: 'resources/abc123/document.pdf',
  })
  @IsOptional()
  @IsString()
  fileKey?: string;

  @ApiProperty({
    description: 'Digital Ocean bucket URL for uploaded resources',
    required: false,
    example:
      'https://stellar-resources.nyc3.digitaloceanspaces.com/resources/abc123/document.pdf',
  })
  @IsOptional()
  @IsString()
  bucketUrl?: string;

  @ApiProperty({
    description:
      'Organization ID (required for super admin, auto-assigned for regular users)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptionalUUID()
  @IsOptional()
  organizationId?: string;
}
