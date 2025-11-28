import {
  IsString,
  IsNumber,
  IsNotEmpty,
  Min,
  Max,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InitUploadDto {
  @ApiProperty({
    description: 'Name of the file to upload',
    example: 'lecture-video.mp4',
  })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'video/mp4',
  })
  @IsString()
  @IsNotEmpty()
  contentType: string;

  @ApiProperty({
    description: 'Number of chunks the file will be split into',
    example: 5,
    minimum: 1,
    maximum: 10000,
  })
  @IsNumber()
  @Min(1)
  @Max(10000)
  chunkCount: number;

  @ApiProperty({
    description: 'Optional bucket name (uses default if not provided)',
    example: 'my-course-bucket',
    required: false,
  })
  @IsOptional()
  @IsString()
  bucketName?: string;
}
