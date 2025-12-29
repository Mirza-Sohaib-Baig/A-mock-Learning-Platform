import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsInt, IsOptional, Min } from 'class-validator';

export class SubmitAnswerDto {
  @ApiProperty({
    description: 'Question ID being answered (UUID for regular exams, custom ID for practicum exams)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsNotEmpty()
  @IsString()
  questionId: string;

  @ApiProperty({
    description: "User's answer - format depends on question type",
    example: 'option_b',
  })
  @IsNotEmpty()
  answer: any;

  @ApiProperty({
    description: 'Question index/order for validation',
    example: 1,
  })
  @IsInt()
  @Min(1)
  questionIndex: number;

  @ApiProperty({
    description: 'Time spent on this question in seconds',
    example: 45,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  timeSpent?: number;
}
