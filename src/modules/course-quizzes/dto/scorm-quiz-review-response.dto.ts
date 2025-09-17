import { ApiProperty } from '@nestjs/swagger';

export class ScormQuizReviewQuestionDto {
  @ApiProperty({
    description: 'Question ID',
    example: 'question_1',
  })
  questionId: string;

  @ApiProperty({
    description: 'Question text',
    example: 'What is the correct way to create a list in Python?',
  })
  questionText: string;

  @ApiProperty({
    description: 'Question options for multiple choice questions',
    example: [
      { id: 'A', text: 'list = {1, 2, 3}' },
      { id: 'B', text: 'list = [1, 2, 3]' },
      { id: 'C', text: 'list = (1, 2, 3)' },
      { id: 'D', text: 'list = <1, 2, 3>' },
    ],
    required: false,
  })
  options?: any[];

  @ApiProperty({
    description: "User's submitted answer",
    example: 'B',
    required: false,
  })
  userAnswer?: any;

  @ApiProperty({
    description: 'Correct answer for the question',
    example: 'B',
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
    description: 'Points for this question (usually 1 for SCORM quizzes)',
    example: 1,
  })
  points: number;
}

export class ScormQuizReviewResponseDto {
  @ApiProperty({
    description: 'SCORM quiz attempt ID',
    example: 'aa196599-9b32-421d-9560-0cd45d885b2f',
  })
  attemptId: string;

  @ApiProperty({
    description: 'Quiz information',
    example: {
      quizTitle: 'Python Fundamentals Quiz',
      lessonSlug: 'lesson-1',
      moduleSlug: 'module-1',
      scoId: 'quiz-1',
      completionThreshold: 80,
    },
  })
  quiz: {
    quizTitle: string;
    lessonSlug: string;
    moduleSlug: string;
    scoId: string;
    completionThreshold: number;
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
      completedAt: '2025-08-15T11:15:00Z',
      timeSpent: 45,
      status: 'completed',
    },
  })
  attempt: {
    attemptNumber: number;
    startedAt: Date;
    completedAt: Date;
    timeSpent: number;
    status: string;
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
      incorrectAnswers: 2,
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
  };

  @ApiProperty({
    description:
      'Detailed breakdown of each question with answers and explanations',
    type: [ScormQuizReviewQuestionDto],
  })
  questions: ScormQuizReviewQuestionDto[];

  @ApiProperty({
    description: 'SCORM-specific data',
    example: {
      lesson_location: 'question_3',
      suspend_data: 'user_progress_data',
      lesson_status: 'completed',
    },
    required: false,
  })
  scormData?: any;

  @ApiProperty({
    description: 'Additional metadata',
    example: {
      completionReason: 'user_finished',
      browser: 'Chrome',
      platform: 'Windows',
    },
    required: false,
  })
  metadata?: any;
}
