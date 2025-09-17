import { ApiProperty } from '@nestjs/swagger';

export class CourseQuizReviewQuestionDto {
  @ApiProperty({
    description: 'Question ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  questionId: string;

  @ApiProperty({
    description: 'Question order in the quiz',
    example: 1,
  })
  order: number;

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
    required: false,
  })
  options?: any;

  @ApiProperty({
    description: 'Maximum points for this question',
    example: 10,
  })
  maxPoints: number;

  @ApiProperty({
    description: 'Points earned by the learner',
    example: 10,
  })
  pointsEarned: number;

  @ApiProperty({
    description: "User's submitted answer",
    example: 'b',
    required: false,
  })
  userAnswer?: any;

  @ApiProperty({
    description: 'Correct answer for the question',
    example: 'b',
  })
  correctAnswer: any;

  @ApiProperty({
    description: "Whether the user's answer was correct",
    example: true,
  })
  isCorrect: boolean;

  @ApiProperty({
    description: 'Explanation for the correct answer',
    example:
      'In Python, lists are created using square brackets []. Curly braces {} create sets or dictionaries, and parentheses () create tuples.',
    required: false,
  })
  explanation?: string;

  @ApiProperty({
    description: 'Feedback for this specific question attempt',
    example: 'Correct! Well done.',
    required: false,
  })
  feedback?: string;

  @ApiProperty({
    description: 'Time spent on this question in seconds',
    example: 45,
    required: false,
  })
  timeSpent?: number;
}

export class CourseQuizReviewResponseDto {
  @ApiProperty({
    description: 'Quiz attempt ID',
    example: 'aa196599-9b32-421d-9560-0cd45d885b2f',
  })
  attemptId: string;

  @ApiProperty({
    description: 'Quiz information',
    example: {
      quizId: 'd8b7f828-20cb-4370-8a45-18a28d1e89d1',
      title: 'Python Fundamentals Quiz',
      description: 'Test your knowledge of Python basics',
      passingScore: 70,
      timeLimit: 60,
      totalPoints: 100,
    },
  })
  quiz: {
    quizId: string;
    title: string;
    description?: string;
    passingScore: number;
    timeLimit: number;
    totalPoints: number;
  };

  @ApiProperty({
    description: 'Course information',
    example: {
      courseId: 'course-uuid-here',
      title: 'Introduction to Python Programming',
    },
  })
  course: {
    courseId: string;
    title: string;
  };

  @ApiProperty({
    description: 'Quiz attempt information',
    example: {
      attemptNumber: 1,
      startedAt: '2025-08-15T10:30:00Z',
      submittedAt: '2025-08-15T11:15:00Z',
      timeSpent: 45,
      status: 'submitted',
      isLate: false,
    },
  })
  attempt: {
    attemptNumber: number;
    startedAt: Date;
    submittedAt: Date;
    timeSpent: number;
    status: string;
    isLate: boolean;
  };

  @ApiProperty({
    description: 'Overall quiz results',
    example: {
      score: 85,
      maxScore: 100,
      percentage: 85,
      passed: true,
      totalQuestions: 10,
      correctAnswers: 8,
      incorrectAnswers: 1,
      unansweredQuestions: 1,
    },
  })
  results: {
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    totalQuestions: number;
    correctAnswers: number;
    incorrectAnswers: number;
    unansweredQuestions: number;
  };

  @ApiProperty({
    description:
      'Detailed breakdown of each question with answers and explanations',
    type: [CourseQuizReviewQuestionDto],
  })
  questions: CourseQuizReviewQuestionDto[];

  @ApiProperty({
    description: 'Next available actions',
    example: {
      canRetake: true,
      remainingAttempts: 2,
      canViewAnswers: true,
    },
  })
  nextActions: {
    canRetake: boolean;
    remainingAttempts: number;
    canViewAnswers: boolean;
  };
}

