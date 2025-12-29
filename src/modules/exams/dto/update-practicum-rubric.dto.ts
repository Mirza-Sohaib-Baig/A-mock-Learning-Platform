import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  ValidateNested,
  IsString,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RubricCriterionDto {
  @ApiProperty({
    description: 'Criterion ID (optional, for updates)',
    example: 'uuid',
    required: false,
  })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty({
    description: 'Criterion content (rich text)',
    example: 'I often think about how to make apps or websites easier to use?',
  })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({
    description: 'Criterion order (for sorting)',
    example: 1,
    required: false,
  })
  @IsOptional()
  order?: number;
}

export class UpdatePracticumRubricDto {
  @ApiProperty({
    description: 'List of rubric criteria',
    type: [RubricCriterionDto],
    example: [
      {
        id: 'uuid-1',
        content: 'I often think about how to make apps or websites easier to use?',
        order: 1,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RubricCriterionDto)
  criteria: RubricCriterionDto[];
}
