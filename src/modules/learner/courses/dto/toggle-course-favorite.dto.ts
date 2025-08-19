import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsOptional } from 'class-validator';

export class ToggleCourseFavoriteDto {
  @ApiProperty({
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Optional metadata for the favorite interaction',
    example: { note: 'Great course for beginners' },
    required: false,
  })
  @IsOptional()
  metadata?: any;
} 