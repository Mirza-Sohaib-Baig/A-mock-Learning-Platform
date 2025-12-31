import { ApiProperty } from '@nestjs/swagger';

export class LearnerInfoDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Full name' })
  fullName: string;

  @ApiProperty({ description: 'Email' })
  email: string;
}

export class ExamInfoDto {
  @ApiProperty({ description: 'Exam ID' })
  examId: string;

  @ApiProperty({ description: 'Exam title' })
  title: string;

  @ApiProperty({ description: 'Duration in minutes' })
  duration: number;

  @ApiProperty({ description: 'Passing score (percentage)' })
  passingScore: number;

  @ApiProperty({ description: 'Maximum attempts (-1 for unlimited)' })
  maxAttempts: number;

  @ApiProperty({ description: 'Total exam score (max marks)' })
  examScore: number;
}

export class SubmissionInfoDto {
  @ApiProperty({ description: 'Attempt number' })
  attemptNumber: number;

  @ApiProperty({ description: 'Submission date' })
  submittedAt: Date;

  @ApiProperty({ description: 'Graded date', nullable: true })
  gradedAt: Date | null;

  @ApiProperty({ description: 'Score', nullable: true })
  score: number | null;

  @ApiProperty({ description: 'Percentage', nullable: true })
  percentage: number | null;

  @ApiProperty({ description: 'Passed status', nullable: true })
  passed: boolean | null;

  @ApiProperty({ description: 'Status' })
  status: string;

  @ApiProperty({ description: 'User answers', nullable: true })
  answers: any;

  @ApiProperty({ description: 'Grading details', nullable: true })
  grading: any;

  @ApiProperty({ description: 'Feedback', nullable: true })
  feedback: string | null;
}

export class QuestionDetailDto {
  @ApiProperty({ description: 'Question ID' })
  id: string;

  @ApiProperty({ description: 'Question content' })
  content: string;

  @ApiProperty({ description: 'Maximum marks for this question' })
  maxMarks: number;

  @ApiProperty({ description: 'Awarded marks (null if not graded yet)', nullable: true })
  awardedMarks: number | null;

  @ApiProperty({ description: 'Question order' })
  order: number;

  @ApiProperty({ description: 'Whether question is required' })
  required: boolean;

  @ApiProperty({ description: 'User answer', nullable: true })
  userAnswer: any;

  @ApiProperty({ description: 'Grading details', nullable: true })
  grading: any;
}

export class RubricInfoDto {
  @ApiProperty({ description: 'Rubric criteria' })
  criteria: any;

  @ApiProperty({ description: 'Total points' })
  totalPoints: number;
}

export class SummaryInfoDto {
  @ApiProperty({ description: 'Duration in minutes' })
  duration: number;

  @ApiProperty({ description: 'Number of questions' })
  questionsCount: number;

  @ApiProperty({ description: 'Maximum marks' })
  maxMarks: number;

  @ApiProperty({ description: 'Passing score (percentage)' })
  passingScore: number;

  @ApiProperty({ description: 'Maximum attempts ("Unlimited" or number)' })
  maxAttempts: string;
}

export class PracticumSubmissionDetailResponseDto {
  @ApiProperty({ description: 'Instance ID' })
  instanceId: string;

  @ApiProperty({ type: LearnerInfoDto, description: 'Learner information' })
  learner: LearnerInfoDto;

  @ApiProperty({ type: ExamInfoDto, description: 'Exam information' })
  exam: ExamInfoDto;

  @ApiProperty({ type: SubmissionInfoDto, description: 'Submission information' })
  submission: SubmissionInfoDto;

  @ApiProperty({ type: [QuestionDetailDto], description: 'Questions with answers and grading' })
  questions: QuestionDetailDto[];

  @ApiProperty({ type: RubricInfoDto, description: 'Rubric information', nullable: true })
  rubric: RubricInfoDto | null;

  @ApiProperty({ type: SummaryInfoDto, description: 'Summary information' })
  summary: SummaryInfoDto;
}

