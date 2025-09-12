import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Length,
  IsOptional,
  IsObject,
} from 'class-validator';

export class UpdateCommentDto {
  @ApiProperty({
    description: 'The updated content of the comment',
    example:
      'This career guide gave me a clearer idea of what roles suit my personality. Super helpful! (Updated)',
    minLength: 1,
    maxLength: 2000,
  })
  @IsNotEmpty({ message: 'Comment content is required' })
  @IsString({ message: 'Comment content must be a string' })
  @Length(1, 2000, {
    message: 'Comment content must be between 1 and 2000 characters',
  })
  content: string;

  @ApiProperty({
    description: 'Optional metadata for the comment',
    example: { source: 'web', device: 'desktop', edited: true },
    required: false,
  })
  @IsOptional()
  @IsObject({ message: 'Metadata must be an object' })
  metadata?: Record<string, any>;
}
