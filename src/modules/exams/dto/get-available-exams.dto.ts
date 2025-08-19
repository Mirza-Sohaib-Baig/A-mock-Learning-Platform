import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsString } from 'class-validator';

export class GetAvailableExamsDto {
  @ApiProperty({
    description: 'Course ID to fetch exams for',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Search term for exam title or description',
    required: false,
    example: 'javascript',
  })
  @IsString()
  @IsOptional()
  search?: string;
}

