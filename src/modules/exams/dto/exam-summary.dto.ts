import { ApiProperty } from '@nestjs/swagger';

export class ExamSummaryDto {
  @ApiProperty({
    description: 'Exam duration in minutes',
    example: 120,
  })
  duration: number;

  @ApiProperty({
    description: 'Total number of questions in the exam',
    example: 25,
  })
  totalQuestions: number;

  @ApiProperty({
    description: 'Total possible score for the exam',
    example: 100,
  })
  totalExamScore: number;

  @ApiProperty({
    description: 'Minimum score required to pass the exam',
    example: 70,
  })
  passingScore: number;

  @ApiProperty({
    description: 'Maximum number of attempts allowed for this exam',
    example: 3,
  })
  maxAttempts: number;
}
