import { IsNotEmpty, IsString, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({ example: 'CS101', description: 'Public course identifier' })
  @IsNotEmpty()
  @IsString()
  publicCourseId: string;

  @ApiProperty({ example: 'Introduction to Programming', description: 'Course title' })
  @IsNotEmpty()
  @IsString()
  title: string;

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
}
