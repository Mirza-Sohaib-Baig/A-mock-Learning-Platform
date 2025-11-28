import {
  IsString,
  IsArray,
  IsNotEmpty,
  ValidateNested,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UploadPartDto {
  @ApiProperty({
    description: 'Part number in the multipart upload',
    example: 1,
  })
  @IsNumber()
  PartNumber: number;

  @ApiProperty({
    description: 'ETag returned from the part upload',
    example: '"abc123def456"',
  })
  @IsString()
  ETag: string;
}

export class CompleteUploadDto {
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

  @ApiProperty({
    description: 'Array of uploaded parts with ETags',
    type: [UploadPartDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UploadPartDto)
  parts: UploadPartDto[];

  @ApiProperty({
    description: 'Bucket name for the upload',
    example: 'new-b5c9e0',
  })
  @IsString()
  @IsNotEmpty()
  bucketName: string;
}
