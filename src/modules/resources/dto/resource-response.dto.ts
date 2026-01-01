import { ApiProperty } from '@nestjs/swagger';
import { ResourceFormat } from '../entities/resource.entity';

export class CategoryResponseDto {
  @ApiProperty()
  categoryId: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ required: false })
  color?: string;

  @ApiProperty({ required: false })
  icon?: string;
}

export class CourseResponseDto {
  @ApiProperty()
  courseId: string | null;

  @ApiProperty()
  title: string;
}

export class UserResponseDto {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  email: string;
}

export class AttachmentResponseDto {
  @ApiProperty()
  attachmentId: string;

  @ApiProperty()
  originalName: string;

  @ApiProperty()
  fileName: string;

  @ApiProperty()
  filePath: string;

  @ApiProperty()
  mimeType: string;

  @ApiProperty()
  fileSize: number;

  @ApiProperty()
  type: string;

  @ApiProperty()
  field: string;

  @ApiProperty()
  downloadCount: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  url: string;

  @ApiProperty()
  directUrl: string;

  @ApiProperty()
  staticUrl: string;
}

export class ResourceResponseDto {
  @ApiProperty()
  resourceId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  categoryId: string;

  @ApiProperty({ enum: ResourceFormat })
  format: ResourceFormat;

  @ApiProperty({ required: false })
  courseId?: string | null;

  @ApiProperty()
  uploadedById: string;

  @ApiProperty({ required: false })
  content?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  downloadCount: number;

  @ApiProperty()
  viewCount: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false })
  bucketUrl?: string | null;

  @ApiProperty({ required: false })
  fileKey?: string | null;

  @ApiProperty({ required: false })
  directUrl?: string | null;

  @ApiProperty({
    required: false,
    description: 'Download URL for the resource file (signed URL valid for 1 hour)',
    example: 'https://stellar-resources.nyc3.digitaloceanspaces.com/resources/abc123/document.pdf?X-Amz-Algorithm=...',
  })
  downloadUrl?: string | null;

  @ApiProperty({ type: CategoryResponseDto })
  category: CategoryResponseDto;

  @ApiProperty({ type: CourseResponseDto, required: false })
  course?: CourseResponseDto;

  @ApiProperty({ type: UserResponseDto })
  uploadedBy: UserResponseDto;

  @ApiProperty({ type: [AttachmentResponseDto] })
  attachments: AttachmentResponseDto[];
}
