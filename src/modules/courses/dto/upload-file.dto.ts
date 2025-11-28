import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
} from 'class-validator';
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
    description: 'File path within the course structure',
  })
  @IsNotEmpty()
  @IsString()
  path: string;

  @ApiProperty({
    example: 'base64encodedcontent...',
    description: 'File content (base64 encoded for binary files)',
  })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiProperty({
    example: 'text/html',
    description: 'MIME type of the file',
    required: false,
  })
  @IsOptional()
  @IsString()
  contentType?: string;

  @ApiProperty({
    enum: FileType,
    example: FileType.LECTURE,
    description: 'Type of file being uploaded',
    required: false,
  })
  @IsOptional()
  @IsEnum(FileType)
  fileType?: FileType;

  @ApiProperty({
    example: 'Introduction to HTML',
    description: 'Title for the file',
    required: false,
  })
  @IsOptional()
  @IsString()
  fileTitle?: string;

  @ApiProperty({
    example: true,
    description: 'Whether to make the file publicly accessible',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  makePublic?: boolean;
}
