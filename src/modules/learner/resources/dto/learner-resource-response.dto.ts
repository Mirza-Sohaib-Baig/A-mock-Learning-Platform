import { ApiProperty } from '@nestjs/swagger';
import { ResourceFormat } from '../../../resources/entities/resource.entity';
import { InteractionType } from '../entities/user-resource-interaction.entity';

export class LearnerResourceResponseDto {
  @ApiProperty({
    description: 'The resource ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  resourceId: string;

  @ApiProperty({
    description: 'The resource title',
    example: 'Introduction to JavaScript',
  })
  title: string;

  @ApiProperty({
    description: 'The resource format',
    enum: ResourceFormat,
    example: ResourceFormat.ARTICLE,
  })
  format: ResourceFormat;

  @ApiProperty({
    description: 'The resource content',
    example: 'This is the content of the resource...',
    nullable: true,
  })
  content: string | null;

  @ApiProperty({
    description: 'Whether the resource is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Download count',
    example: 150,
  })
  downloadCount: number;

  @ApiProperty({
    description: 'View count',
    example: 500,
  })
  viewCount: number;

  @ApiProperty({
    description: 'When the resource was created',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'When the resource was last updated',
    example: '2024-01-01T00:00:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Azure Blob Storage container URL for the resource file',
    example:
      'https://youraccount.blob.core.windows.net/stellar-resources/resources/123e4567-e89b-12d3-a456-426614174000/document.pdf',
    nullable: true,
  })
  bucketUrl?: string | null;

  @ApiProperty({
    description: 'Azure Blob Storage blob name (file key) for the resource file',
    example: 'resources/123e4567-e89b-12d3-a456-426614174000/document.pdf',
    nullable: true,
  })
  fileKey?: string | null;

  @ApiProperty({
    description: 'Direct access URL for the resource file',
    example:
      'https://youraccount.blob.core.windows.net/stellar-resources/resources/123e4567-e89b-12d3-a456-426614174000/document.pdf',
    nullable: true,
  })
  directUrl?: string | null;

  @ApiProperty({
    description: 'Category information',
    example: {
      categoryId: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Programming',
      description: 'Programming related resources',
    },
  })
  category: {
    categoryId: string;
    name: string;
    description: string;
  };

  @ApiProperty({
    description: 'Course information (if applicable)',
    example: {
      courseId: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Web Development Fundamentals',
    },
    nullable: true,
  })
  course: {
    courseId: string;
    title: string | null;
  } | null;

  @ApiProperty({
    description: 'Uploader information',
    example: {
      userId: '123e4567-e89b-12d3-a456-426614174000',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
    },
  })
  uploadedBy: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({
    description: 'User interactions with this resource',
    example: {
      isFavorited: true,
      isLiked: true,
      isDisliked: false,
    },
  })
  userInteractions: {
    isFavorited: boolean;
    isLiked: boolean;
    isDisliked: boolean;
  };

  @ApiProperty({
    description:
      'Whether the user is enrolled in the course (if resource is course-specific)',
    example: true,
    nullable: true,
  })
  isEnrolledInCourse: boolean | null;

  @ApiProperty({
    description: 'Resource statistics',
    example: {
      totalLikes: 25,
      totalDislikes: 2,
      totalFavorites: 15,
    },
  })
  statistics: {
    totalLikes: number;
    totalDislikes: number;
    totalFavorites: number;
  };

  @ApiProperty({
    description: 'Attachments associated with this resource',
    example: [
      {
        attachmentId: '123e4567-e89b-12d3-a456-426614174000',
        originalName: 'document.pdf',
        fileName: 'uuid-filename.pdf',
        filePath: '/uploads/resources/',
        mimeType: 'application/pdf',
        fileSize: 1024000,
        type: 'pdf',
        field: 'document',
        downloadCount: 5,
        url: 'http://localhost:3000/api/attachments/123e4567-e89b-12d3-a456-426614174000',
        directUrl:
          'http://localhost:3000/api/attachments/file/uuid-filename.pdf',
        staticUrl: 'http://localhost:3000/uploads/resource/uuid-filename.pdf',
      },
    ],
    type: 'array',
  })
  attachments: Array<{
    attachmentId: string;
    originalName: string;
    fileName: string;
    filePath: string;
    mimeType: string;
    fileSize: number;
    type: string;
    field: string;
    downloadCount: number;
    url: string;
    directUrl: string;
    staticUrl: string;
  }>;

  @ApiProperty({
    description: 'Video metadata (playbackId and muxUri) for video resources',
    example: {
      playbackId: 'vD12345',
      muxUri: 'https://stream.mux.com/vD12345.m3u8',
      assetId: 'abc123',
      status: 'ready',
      duration: 360,
      aspectRatio: '16:9',
      mp4Url: 'https://...',
      fileName: 'video.mp4',
      uploadedAt: '2024-01-01T00:00:00.000Z',
    },
    nullable: true,
    required: false,
  })
  videoMetadata?: {
    playbackId: string;
    muxUri: string;
    assetId?: string;
    status?: string;
    duration?: number;
    aspectRatio?: string;
    mp4Url?: string;
    fileName?: string;
    uploadedAt?: string;
  } | null;
}
