import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Length,
  IsOptional,
  IsUUID,
  IsObject,
} from 'class-validator';

export class CreateReplyDto {
  @ApiProperty({
    description: 'The content of the reply',
    example:
      'Loved the personality test! It was a great way to understand my strengths and weaknesses.',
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
    description: 'The ID of the parent reply if this is a nested reply',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsUUID(4, { message: 'Parent reply ID must be a valid UUID' })
  parentReplyId?: string;

  @ApiProperty({
    description: 'The ID of the user being replied to',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsUUID(4, { message: 'Reply to user ID must be a valid UUID' })
  replyToUserId?: string;

  @ApiProperty({
    description: 'Optional metadata for the reply',
    example: { source: 'web', device: 'desktop' },
    required: false,
  })
  @IsOptional()
  @IsObject({ message: 'Metadata must be an object' })
  metadata?: Record<string, any>;
}
