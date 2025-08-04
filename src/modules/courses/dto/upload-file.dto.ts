import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
    description: 'File content to upload' 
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
    example: 'lecture', 
    description: 'File type (lecture, video, project, quiz)',
    required: false 
  })
  @IsOptional()
  @IsString()
  fileType?: string;

  @ApiProperty({ 
    example: 'Lecture: JS Overview', 
    description: 'File title',
    required: false 
  })
  @IsOptional()
  @IsString()
  fileTitle?: string;
} 