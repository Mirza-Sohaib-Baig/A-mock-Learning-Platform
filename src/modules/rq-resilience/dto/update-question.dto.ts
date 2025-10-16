import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
} from 'class-validator';

export class UpdateQuestionDto {
  @ApiProperty({
    description: 'Question text',
    example: 'Updated question text',
    required: false,
  })
  @IsString()
  @IsOptional()
  questionText?: string;

  @ApiProperty({
    description: 'Question order within section',
    example: 2,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  order?: number;

  @ApiProperty({
    description: 'Whether the question is required',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiProperty({
    description: 'Question options (for choice-based questions)',
    required: false,
  })
  @IsObject()
  @IsOptional()
  options?: any;

  @ApiProperty({
    description: 'Additional settings',
    required: false,
  })
  @IsObject()
  @IsOptional()
  settings?: any;
}

