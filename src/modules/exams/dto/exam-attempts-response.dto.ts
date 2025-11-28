import { ApiProperty } from '@nestjs/swagger';
import { ExamCategory, ExamSubtype } from '../entities/exam.entity';

export class StartExamAttemptResponseDto {
  @ApiProperty({
    description: 'The unique ID of the created attempt',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  attemptId: string;

  @ApiProperty({
    description: 'The attempt number (1, 2, 3, etc.)',
    example: 1,
  })
  attemptNumber: number;

  @ApiProperty({
    description: 'The exam ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  examId: string;

  @ApiProperty({
    description: 'The exam category',
    example: 'proctored',
    enum: ExamCategory,
  })
  examCategory: ExamCategory;

  @ApiProperty({
    description: 'The exam subtype (if applicable)',
    example: 'final',
    enum: ExamSubtype,
    nullable: true,
  })
  examSubtype: ExamSubtype | null;

  @ApiProperty({
    description: 'When the attempt was started',
    example: '2024-11-28T10:00:00Z',
  })
  startedAt: Date;
}

export class ExamAttemptsSummaryDto {
  @ApiProperty({
    description: 'Number of attempts made by the user for this exam',
    example: 2,
  })
  attemptsMade: number;

  @ApiProperty({
    description:
      'Maximum attempts allowed for this exam (null means unlimited)',
    example: 3,
    nullable: true,
  })
  maxAttempts: number | null;

  @ApiProperty({
    description:
      'Remaining attempts for the user (null means unlimited or when maxAttempts is null)',
    example: 1,
    nullable: true,
  })
  remainingAttempts: number | null;

  @ApiProperty({
    description: 'Whether the user can start a new attempt',
    example: true,
  })
  canRetake: boolean;
}
