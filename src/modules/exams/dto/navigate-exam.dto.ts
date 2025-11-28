import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min, IsOptional } from 'class-validator';

export class NavigateExamDto {
  @ApiProperty({
    description: 'Navigation direction or specific question number',
    example: 'next',
    enum: ['previous', 'next', 'specific'],
  })
  @IsIn(['previous', 'next', 'specific'])
  direction: 'previous' | 'next' | 'specific';

  @ApiProperty({
    description:
      'Specific question number to navigate to (only required when direction is "specific")',
    example: 3,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  questionNumber?: number;
}
