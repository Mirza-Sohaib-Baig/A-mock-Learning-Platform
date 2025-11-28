import { ApiProperty } from '@nestjs/swagger';

export class ExamQuestionResponseDto {
  @ApiProperty({
    description: 'Question ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  questionId: string;

  @ApiProperty({
    description: 'Question text',
    example: 'What is the correct way to create a list in Python?',
  })
  questionText: string;

  @ApiProperty({
    description: 'Type of question',
    example: 'multiple_choice',
    enum: [
      'multiple_choice',
      'true_false',
      'essay',
      'short_answer',
      'matching',
      'fill_in_the_blank',
      'numerical',
      'likert_scale',
      'ranking',
      'rating',
      'single_choice',
      'text',
      'long_text',
    ],
  })
  questionType: string;

  @ApiProperty({
    description: 'Question options for multiple choice, true/false, etc.',
    example: [
      { id: 'a', text: 'list = {1, 2, 3}' },
      { id: 'b', text: 'list = [1, 2, 3]' },
      { id: 'c', text: 'list = (1, 2, 3)' },
      { id: 'd', text: 'list = <1, 2, 3>' },
    ],
  })
  options?: any;

  @ApiProperty({
    description: 'Points for this question',
    example: 2,
  })
  points: number;

  @ApiProperty({
    description: 'Question order/index',
    example: 1,
  })
  order: number;

  @ApiProperty({
    description: 'Whether this question is required',
    example: true,
  })
  isRequired: boolean;

  @ApiProperty({
    description: "User's current answer (if any)",
    example: 'option_b',
    required: false,
  })
  userAnswer?: any;
}

export class ExamSessionResponseDto {
  @ApiProperty({
    description: 'Exam instance ID',
    example: 'aa196599-9b32-421d-9560-0cd45d885b2f',
  })
  instanceId: string;

  @ApiProperty({
    description: 'Exam information',
    example: {
      examId: 'd8b7f828-20cb-4370-8a45-18a28d1e89d1',
      title: 'Python Fundamentals Quiz',
      duration: 120,
      totalQuestions: 5,
    },
  })
  exam: {
    examId: string;
    title: string;
    description?: string;
    duration: number;
    totalQuestions: number;
    passingScore: number;
    instructions?: string;
  };

  @ApiProperty({
    description: 'Current question details',
    type: ExamQuestionResponseDto,
  })
  currentQuestion: ExamQuestionResponseDto;

  @ApiProperty({
    description: 'Session information',
    example: {
      startedAt: '2025-08-15T10:30:00Z',
      remainingTimeMinutes: 115,
      currentQuestionIndex: 1,
      totalQuestions: 5,
      answeredQuestions: 0,
    },
  })
  session: {
    startedAt: Date;
    remainingTimeMinutes: number;
    currentQuestionIndex: number;
    totalQuestions: number;
    answeredQuestions: number;
    canGoBack: boolean;
    canGoForward: boolean;
  };

  @ApiProperty({
    description: 'Navigation information',
    example: {
      hasPrevious: false,
      hasNext: true,
      canSubmit: false,
    },
  })
  navigation: {
    hasPrevious: boolean;
    hasNext: boolean;
    canSubmit: boolean;
  };
}
