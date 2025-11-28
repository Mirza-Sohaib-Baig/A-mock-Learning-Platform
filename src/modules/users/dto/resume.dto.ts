import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

// Custom validator for resume file types
export const ResumeFileFilter = (
  req: any,
  file: Express.Multer.File,
  callback: any,
) => {
  // Allowed file types for resumes
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/rtf',
  ];

  const allowedExtensions = ['.pdf', '.doc', '.docx', '.txt', '.rtf'];

  // Check MIME type
  if (allowedMimeTypes.includes(file.mimetype)) {
    callback(null, true);
    return;
  }

  // Check file extension as fallback
  const fileExtension = file.originalname
    .toLowerCase()
    .substring(file.originalname.lastIndexOf('.'));
  if (allowedExtensions.includes(fileExtension)) {
    callback(null, true);
    return;
  }

  callback(
    new Error(
      'Invalid file type. Only PDF, DOC, DOCX, TXT, and RTF files are allowed.',
    ),
    false,
  );
};

export class UploadResumeDto {
  @ApiProperty({
    description: 'Resume title/name',
    example: 'Software Engineer Resume 2025',
    required: true,
  })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Resume description or notes',
    example: 'Updated resume with latest experience and skills',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class ResumeResponseDto {
  @ApiProperty({ description: 'Resume file path' })
  resumePath: string;

  @ApiProperty({ description: 'Resume title' })
  title: string;

  @ApiProperty({ description: 'Resume description', required: false })
  description?: string;

  @ApiProperty({ description: 'File name' })
  fileName: string;

  @ApiProperty({ description: 'Original file name' })
  originalName: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ description: 'File MIME type' })
  mimeType: string;

  @ApiProperty({ description: 'Upload timestamp' })
  uploadedAt: Date;

  @ApiProperty({ description: 'Download URL' })
  downloadUrl: string;
}
