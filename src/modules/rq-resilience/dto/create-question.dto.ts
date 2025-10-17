import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsObject,
} from 'class-validator';
import { RQQuestionType } from '../enums/question-type.enum';

export class CreateQuestionDto {
  @ApiProperty({
    description: 'Question text',
    example: 'What is your experience level with marketing?',
  })
  @IsString()
  @IsNotEmpty()
  questionText: string;

  @ApiProperty({
    description: 'Question type',
    enum: RQQuestionType,
    example: RQQuestionType.SINGLE_CHOICE,
  })
  @IsEnum(RQQuestionType)
  questionType: RQQuestionType;

  @ApiProperty({
    description: 'Question order within section',
    example: 1,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  order?: number;

  @ApiProperty({
    description: 'Whether the question is required',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiProperty({
    description: 'Question options (for choice-based questions)',
    example: {
      choices: [
        { id: 'opt1', text: 'Beginner' },
        { id: 'opt2', text: 'Intermediate' },
        { id: 'opt3', text: 'Advanced' },
      ],
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  options?: any;

  @ApiProperty({
    description: 'Additional settings (for rating, scale, etc.)',
    example: { 
      min: 0, 
      max: 10, 
      step: 1,
      labels: {
        min: 'Not at all',
        max: 'Completely'
      }
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  settings?: any;
}

