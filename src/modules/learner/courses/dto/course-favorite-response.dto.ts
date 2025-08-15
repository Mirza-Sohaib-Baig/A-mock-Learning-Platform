import { ApiProperty } from '@nestjs/swagger';

export class CourseFavoriteResponseDto {
  @ApiProperty({
    description: 'Whether the course is now favorited',
    example: true,
  })
  isFavorited: boolean;

  @ApiProperty({
    description: 'The action that was performed',
    example: 'added_to_favorites',
    enum: ['added_to_favorites', 'removed_from_favorites'],
  })
  action: 'added_to_favorites' | 'removed_from_favorites';

  @ApiProperty({
    description: 'The course ID',
    example: 'uuid-here',
  })
  courseId: string;

  @ApiProperty({
    description: 'The user ID',
    example: 'uuid-here',
  })
  userId: string;

  @ApiProperty({
    description: 'Timestamp of the action',
    example: '2024-01-01T00:00:00.000Z',
  })
  timestamp: Date;
} 