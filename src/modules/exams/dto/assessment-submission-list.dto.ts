import { ApiProperty } from '@nestjs/swagger';

export class AssessmentSubmissionItemDto {
  @ApiProperty({ description: 'Exam instance ID' })
  instanceId: string;

  @ApiProperty({ description: 'Learner full name' })
  learnerName: string;

  @ApiProperty({ description: 'Learner user ID' })
  learnerId: string;

  @ApiProperty({ description: 'Course name' })
  courseName: string;

  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Assessment type (e.g., "Practicum", "Proctored")' })
  assessmentType: string;

  @ApiProperty({ description: 'Submission date' })
  submittedAt: Date;

  @ApiProperty({ description: 'Grade (score/percentage or null if not graded)', nullable: true })
  grade: string | null;

  @ApiProperty({ description: 'Status (Graded or Pending)', enum: ['Graded', 'Pending'] })
  status: 'Graded' | 'Pending';

  @ApiProperty({ description: 'Attempt number' })
  attemptNumber: number;

  @ApiProperty({ description: 'Exam ID' })
  examId: string;

  @ApiProperty({ description: 'Exam title' })
  examTitle: string;
}

export class AssessmentSubmissionListResponseDto {
  @ApiProperty({ type: [AssessmentSubmissionItemDto], description: 'List of submissions' })
  items: AssessmentSubmissionItemDto[];

  @ApiProperty({ description: 'Total number of submissions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

