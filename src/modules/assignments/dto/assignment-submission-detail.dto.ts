import { ApiProperty } from '@nestjs/swagger';

export class LearnerInfoDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Full name' })
  fullName: string;

  @ApiProperty({ description: 'Email' })
  email: string;
}

export class AssignmentInfoDto {
  @ApiProperty({ description: 'Assignment path' })
  assignmentPath: string;

  @ApiProperty({ description: 'Assignment title' })
  title: string;

  @ApiProperty({ description: 'Assignment description', nullable: true })
  description: string | null;

  @ApiProperty({ description: 'Total marks for the assignment' })
  totalMarks: number;

  @ApiProperty({ description: 'Due date', nullable: true })
  dueDate: Date | null;

  @ApiProperty({ description: 'Maximum attempts (-1 for unlimited)' })
  maxAttempts: number;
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

  @ApiProperty({ description: 'Status' })
  status: string;

  @ApiProperty({ description: 'Submission metadata', nullable: true })
  metadata: any;
}

export class RequirementDetailDto {
  @ApiProperty({ description: 'Requirement ID' })
  id: string;

  @ApiProperty({ description: 'Requirement type (file, link, text, code)' })
  type: string;

  @ApiProperty({ description: 'Requirement title' })
  title: string;

  @ApiProperty({ description: 'Requirement description', nullable: true })
  description: string | null;

  @ApiProperty({ description: 'Maximum marks for this requirement' })
  maxMarks: number;

  @ApiProperty({ description: 'Awarded marks (null if not graded yet)', nullable: true })
  awardedMarks: number | null;

  @ApiProperty({ description: 'Whether requirement is required' })
  required: boolean;

  @ApiProperty({ description: 'User submission for this requirement', nullable: true })
  userSubmission: {
    type: string;
    // For text requirements
    textContent?: string;
    // For file requirements
    fileName?: string;
    fileSize?: number;
    downloadUrl?: string;
    // For link requirements
    url?: string;
    description?: string;
    // For code requirements
    codeContent?: string;
    // For code requirements with file attachments (ZIP files)
    // fileName, fileSize, and downloadUrl are also used for code submissions with files
  } | null;

  @ApiProperty({ description: 'Grading feedback', nullable: true })
  feedback: string | null;
}

export class AssignmentSubmissionDetailResponseDto {
  @ApiProperty({ description: 'Instance ID' })
  instanceId: string;

  @ApiProperty({ type: LearnerInfoDto, description: 'Learner information' })
  learner: LearnerInfoDto;

  @ApiProperty({ type: AssignmentInfoDto, description: 'Assignment information' })
  assignment: AssignmentInfoDto;

  @ApiProperty({ type: SubmissionInfoDto, description: 'Submission information' })
  submission: SubmissionInfoDto;

  @ApiProperty({ type: [RequirementDetailDto], description: 'Requirements with submissions and grading' })
  requirements: RequirementDetailDto[];

  @ApiProperty({ description: 'Overall feedback', nullable: true })
  overallFeedback: string | null;

  @ApiProperty({ description: 'Graded by user ID', nullable: true })
  gradedBy: string | null;
}

