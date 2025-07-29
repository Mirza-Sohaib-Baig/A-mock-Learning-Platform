import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsObject,
} from 'class-validator';

export class CreateRubricDto {
  @ApiProperty({
    description: 'Rubric title',
    example: 'Essay Grading Rubric',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Rubric description',
    example: 'This rubric evaluates essay responses based on content, structure, and grammar.',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Structured rubric criteria',
    example: {
      content: { criteria: 'Relevance and depth of content' },
      structure: { criteria: 'Organization and flow' },
      grammar: { criteria: 'Grammar and spelling' },
      creativity: { criteria: 'Originality and creativity' },
    },
  })
  @IsObject()
  criteria: any;

  @ApiProperty({
    description: 'Instructions for using this rubric',
    example: 'Grade each criterion independently.',
    required: false,
  })
  @IsString()
  @IsOptional()
  instructions?: string;
} 