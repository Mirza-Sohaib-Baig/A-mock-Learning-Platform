import { IsNotEmpty, IsString, IsOptional, IsUUID, IsNumber, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({ example: 'Introduction to Programming', description: 'Course title' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ example: 'Learn the basics of programming', description: 'Course description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 120, description: 'Course duration in minutes', required: false })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({ example: 'Beginner', description: 'Course level', required: false })
  @IsOptional()
  @IsString()
  level?: string;

  @ApiProperty({ example: 'English', description: 'Course language', required: false })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiProperty({ example: 'Online', description: 'Course delivery mode', required: false })
  @IsOptional()
  @IsString()
  deliveryMode?: string;

  @ApiProperty({ example: 'uuid-here', description: 'Instructor user ID', required: false })
  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @ApiProperty({ example: 'uuid-here', description: 'Organization ID', required: false })
  @IsOptional()
  @IsUUID()
  organizationId?: string;
}