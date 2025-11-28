import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AbortUploadDto {
  @ApiProperty({
    description: 'Upload ID from the initiated upload',
    example: 'abc123def456',
  })
  @IsString()
  @IsNotEmpty()
  uploadId: string;

  @ApiProperty({
    description: 'File key from the initiated upload',
    example: 'uploads/1234567890-lecture-video.mp4',
  })
  @IsString()
  @IsNotEmpty()
  fileKey: string;

  @ApiProperty({
    description: 'Optional bucket name (uses default if not provided)',
    example: 'my-course-bucket',
    required: false,
  })
  @IsOptional()
  @IsString()
  bucketName?: string;
}
