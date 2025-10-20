import {
  IsOptional,
  IsString,
  IsEnum,
  IsBoolean,
  IsNumber,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum CourseType {
  SELF_PACED = 'self-paced',
  INSTRUCTOR_LED = 'instructor-led',
}

export class ImportCourseDto {
  @ApiPropertyOptional({
    enum: CourseType,
    description: 'Type of course to create from SCORM package',
  })
  @IsOptional()
  @IsEnum(CourseType)
  courseType?: CourseType;

  @ApiPropertyOptional({
    description: 'Save course as draft after import',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  saveAsDraft?: boolean;

  @ApiPropertyOptional({
    description: 'Publish course immediately after import',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  publishImmediately?: boolean;
}

export class ScormValidationResultDto {
  @ApiProperty({ description: 'Whether the SCORM package is valid' })
  isValid: boolean;

  @ApiProperty({ description: 'SCORM version detected' })
  scormVersion: string;

  @ApiProperty({ description: 'List of validation errors' })
  errors: string[];

  @ApiProperty({ description: 'Course preview information' })
  preview: {
    title: string;
    description?: string;
    totalModules: number;
    totalLessons: number;
    estimatedDuration?: number;
    scormMetadata?: any;
  };
}

export class ImportPreviewDto {
  @ApiProperty({ description: 'Course title from SCORM manifest' })
  title: string;

  @ApiPropertyOptional({
    description: 'Course description from SCORM manifest',
  })
  description?: string;

  @ApiProperty({ description: 'Total number of modules' })
  totalModules: number;

  @ApiProperty({ description: 'Total number of lessons' })
  totalLessons: number;

  @ApiPropertyOptional({ description: 'Estimated duration in minutes' })
  estimatedDuration?: number;

  @ApiPropertyOptional({ description: 'SCORM metadata' })
  scormMetadata?: any;
}

export class RecentImportDto {
  @ApiProperty({ description: 'Import ID' })
  importId: string;

  @ApiProperty({ description: 'Course title' })
  courseTitle: string;

  @ApiPropertyOptional({ description: 'Course description' })
  description?: string;

  @ApiProperty({ description: 'Date imported' })
  importedAt: Date;

  @ApiProperty({ description: 'User who imported' })
  importedBy: string;

  @ApiProperty({ description: 'Import status' })
  status: string;

  @ApiPropertyOptional({ description: 'Course ID if successfully imported' })
  courseId?: string | null;

  @ApiPropertyOptional({ description: 'Total number of modules' })
  totalModules?: number;

  @ApiPropertyOptional({ description: 'Total number of lessons' })
  totalLessons?: number;

  @ApiPropertyOptional({ description: 'Estimated duration in minutes' })
  estimatedDuration?: number;

  @ApiPropertyOptional({
    description: 'SCORM version (1.2 or 2004)',
  })
  scormVersion?: string;

  @ApiPropertyOptional({
    description: 'Preview of course modules (first 3 module titles)',
    type: [String],
  })
  moduleHighlights?: string[];
}

export class ImportStatusDto {
  @ApiProperty({ description: 'Import ID' })
  importId: string;

  @ApiProperty({ description: 'Current import status' })
  status: string;

  @ApiPropertyOptional({ description: 'Progress percentage (0-100)' })
  progress?: number;

  @ApiPropertyOptional({ description: 'Total number of files to upload' })
  totalFiles?: number | null;

  @ApiPropertyOptional({ description: 'Current file number being uploaded' })
  currentFileNumber?: number | null;

  @ApiPropertyOptional({ description: 'Current file name being uploaded' })
  currentFileName?: string | null;

  @ApiPropertyOptional({ description: 'Error message if failed' })
  errorMessage?: string | null;

  @ApiPropertyOptional({ description: 'Course ID if completed' })
  courseId?: string | null;

  @ApiPropertyOptional({ description: 'Bucket URL if completed' })
  bucketUrl?: string | null;
}
