import { IsNotEmpty, IsString, IsUUID, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StartScormQuizAttemptDto {
  @ApiProperty({ example: 'uuid-here', description: 'Course ID' })
  @IsNotEmpty()
  @IsUUID()
  courseId: string;

  @ApiProperty({ example: 'lesson-1-js-overview', description: 'Lesson slug from course manifest' })
  @IsNotEmpty()
  @IsString()
  lessonSlug: string;

  @ApiProperty({ example: 'module-1-js-basics', description: 'Module slug from course manifest' })
  @IsNotEmpty()
  @IsString()
  moduleSlug: string;

  @ApiProperty({ example: 'JS Quiz', description: 'Quiz title from manifest' })
  @IsNotEmpty()
  @IsString()
  quizTitle: string;

  @ApiProperty({ example: 'quiz_1', description: 'SCORM SCO ID from manifest' })
  @IsNotEmpty()
  @IsString()
  scoId: string;

  @ApiProperty({ 
    example: {
      browser: "Chrome",
      version: "120.0.0.0",
      platform: "Windows"
    }, 
    description: 'Additional metadata for the attempt', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  metadata?: any;
} 