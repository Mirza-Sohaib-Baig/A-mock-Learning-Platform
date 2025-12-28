import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  ValidateNested,
  IsString,
  IsBoolean,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AssessmentQuestionDto {
  @ApiProperty({
    description: 'Question ID (optional, for updates)',
    example: 'uuid',
    required: false,
  })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty({
    description: 'Question content (rich text)',
    example: 'I often think about how to make apps or websites easier to use?',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'Whether the question is required',
    example: true,
    default: true,
  })
  @IsBoolean()
  required: boolean;

  @ApiProperty({
    description: 'Question order (for sorting)',
    example: 1,
    required: false,
  })
  @IsOptional()
  order?: number;
}

export class UpdatePracticumProblemDto {
  @ApiProperty({
    description: 'List of assessment questions',
    type: [AssessmentQuestionDto],
    example: [
      {
        id: 'uuid-1',
        content: 'I often think about how to make apps or websites easier to use?',
        required: true,
        order: 1,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssessmentQuestionDto)
  questions: AssessmentQuestionDto[];
}
