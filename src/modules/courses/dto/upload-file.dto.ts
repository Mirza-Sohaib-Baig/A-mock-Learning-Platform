import { IsNotEmpty, IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum FileType {
  LECTURE = 'lecture',
  VIDEO = 'video',
  PROJECT = 'project',
  QUIZ = 'quiz',
}

export class UploadFileDto {
  @ApiProperty({ 
    example: 'module-1/lesson-1/lecture.html', 
    description: 'File path within the course bucket' 
  })
  @IsNotEmpty()
  @IsString()
  path: string;

  @ApiProperty({ 
    example: '<!DOCTYPE html><html><body><h1>Welcome to JavaScript</h1></body></html>', 
    description: 'File content to upload (for text files) or base64 encoded video (for video files)' 
  })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiProperty({ 
    example: 'text/html', 
    description: 'MIME type of the file content',
    required: false 
  })
  @IsOptional()
  @IsString()
  contentType?: string;

  @ApiProperty({ 
    enum: FileType,
    example: 'lecture', 
    description: 'File type',
    required: false 
  })
  @IsOptional()
  @IsEnum(FileType)
  fileType?: FileType;

  @ApiProperty({ 
    example: 'Lecture: JS Overview', 
    description: 'File title',
    required: false 
  })
  @IsOptional()
  @IsString()
  fileTitle?: string;
} 