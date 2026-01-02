import { ApiProperty } from '@nestjs/swagger';

export class LearnerAssignmentSubmissionItemDto {
  @ApiProperty({ description: 'Assignment instance ID' })
  instanceId: string;

  @ApiProperty({ description: 'Course name' })
  courseName: string;

  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Assignment path' })
  assignmentPath: string;

  @ApiProperty({ description: 'Assignment title' })
  assignmentTitle: string;

  @ApiProperty({ description: 'Submission date' })
  submittedAt: Date;

  @ApiProperty({ description: 'Grade (score/percentage or null if not graded)', nullable: true })
  grade: string | null;

  @ApiProperty({ description: 'Status (Graded or Pending)', enum: ['Graded', 'Pending'] })
  status: 'Graded' | 'Pending';

  @ApiProperty({ description: 'Total marks for the assignment' })
  totalMarks: number;
}

export class LearnerAssignmentSubmissionListResponseDto {
  @ApiProperty({ type: [LearnerAssignmentSubmissionItemDto], description: 'List of submissions' })
  items: LearnerAssignmentSubmissionItemDto[];

  @ApiProperty({ description: 'Total number of submissions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

