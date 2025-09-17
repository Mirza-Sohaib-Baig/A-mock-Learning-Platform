import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Length,
  IsOptional,
  IsObject,
} from 'class-validator';

export class UpdateReplyDto {
  @ApiProperty({
    description: 'The updated content of the reply',
    example:
      'Loved the personality test! It was a great way to understand my strengths and weaknesses. (Updated)',
    minLength: 1,
    maxLength: 2000,
  })
  @IsNotEmpty({ message: 'Reply content is required' })
  @IsString({ message: 'Reply content must be a string' })
  @Length(1, 2000, {
    message: 'Reply content must be between 1 and 2000 characters',
  })
  content: string;

  @ApiProperty({
    description: 'Optional metadata for the reply',
    example: { source: 'web', device: 'desktop', edited: true },
    required: false,
  })
  @IsOptional()
  @IsObject({ message: 'Metadata must be an object' })
  metadata?: Record<string, any>;
}
