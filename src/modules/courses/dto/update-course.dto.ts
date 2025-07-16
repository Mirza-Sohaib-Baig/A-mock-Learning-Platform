import { IsOptional, IsString, IsUUID, IsNumber, IsArray, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCourseDto {
  @ApiProperty({ example: 'CS101', description: 'Public course identifier', required: false })
  @IsOptional()
  @IsString()
  publicCourseId?: string;

  @ApiProperty({ example: 'Introduction to Programming', description: 'Course title', required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: 'Learn the basics of programming', description: 'Course description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'uuid-here', description: 'Instructor user ID', required: false })
  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @ApiProperty({ example: 'uuid-here', description: 'Organization ID', required: false })
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiProperty({ example: 99.99, description: 'Course price', required: false })
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiProperty({ example: 120, description: 'Course duration in minutes', required: false })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({ example: 'beginner', description: 'Course difficulty level', required: false })
  @IsOptional()
  @IsString()
  difficulty?: string;

  @ApiProperty({ example: ['programming', 'javascript'], description: 'Course tags', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}