import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';

export class RatingAnswerDto {
  @ApiProperty({
    description: 'The rating value selected by the user',
    example: 7,
    minimum: 0,
    maximum: 10,
  })
  @IsNumber()
  @Min(0)
  @Max(10)
  value: number;

  @ApiProperty({
    description: 'Optional comment or explanation for the rating',
    example: 'I feel this way because...',
    required: false,
  })
  @IsOptional()
  comment?: string;
}

export class RatingQuestionSettingsDto {
  @ApiProperty({
    description: 'Minimum rating value',
    example: 0,
    default: 0,
  })
  @IsNumber()
  @Min(0)
  min: number = 0;

  @ApiProperty({
    description: 'Maximum rating value',
    example: 10,
    default: 10,
  })
  @IsNumber()
  @Min(1)
  max: number = 10;

  @ApiProperty({
    description: 'Step size for the rating scale',
    example: 1,
    default: 1,
  })
  @IsNumber()
  @Min(0.1)
  step: number = 1;

  @ApiProperty({
    description: 'Labels for the rating scale endpoints and middle point',
    example: {
      min: 'Not at all',
      middle: 'Somewhat',
      max: 'Completely'
    },
    required: false,
  })
  @IsOptional()
  labels?: {
    min?: string;
    middle?: string;
    max?: string;
  };

  @ApiProperty({
    description: 'Whether to show all numbers on the scale',
    example: true,
    default: true,
  })
  @IsOptional()
  showNumbers?: boolean = true;

  @ApiProperty({
    description: 'Whether to allow decimal values',
    example: false,
    default: false,
  })
  @IsOptional()
  allowDecimals?: boolean = false;
}
