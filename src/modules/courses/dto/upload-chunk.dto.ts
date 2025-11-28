import { IsString, IsNumber, IsNotEmpty, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UploadChunkDto {
  @ApiProperty({
    description: 'Part number in the multipart upload',
    example: 1,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  partNumber: number;

  @ApiProperty({
    description: 'Upload ID from the init response',
    example: 'abc123def456',
  })
  @IsString()
  @IsNotEmpty()
  uploadId: string;

  @ApiProperty({
    description: 'File key from the init response',
    example: 'uploads/1234567890-video.mp4',
  })
  @IsString()
  @IsNotEmpty()
  fileKey: string;
}
