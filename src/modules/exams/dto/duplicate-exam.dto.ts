import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class DuplicateExamDto {
  @ApiProperty({
    description: 'New title for the duplicated exam (optional)',
    example: 'JavaScript Quiz - Spring 2024',
    required: false,
  })
  @IsString()
  @IsOptional()
  newTitle?: string;
} 