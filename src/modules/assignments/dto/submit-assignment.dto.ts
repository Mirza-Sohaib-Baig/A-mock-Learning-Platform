import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

// Individual requirement submission DTOs
export class RequirementSubmissionDto {
  @ApiProperty({
    example: 'req1756988627250',
    description: 'Requirement ID from assignment definition',
  })
  @IsNotEmpty()
  @IsString()
  requirementId: string;

  @ApiProperty({
    example: 'file',
    description: 'Type of requirement',
    enum: ['file', 'link', 'text', 'code', 'zip'],
  })
  @IsNotEmpty()
  @IsEnum(['file', 'link', 'text', 'code', 'zip'])
  type: string;

  // For file submissions
  @ApiProperty({
    example: 'assignment.docx',
    description:
      'File name (for file requirements) - optional, will use uploaded file name if not provided',
    required: false,
  })
  @IsOptional()
  @IsString()
  fileName?: string;

  // For link submissions
  @ApiProperty({
    example: 'https://github.com/username/repo',
    description: 'URL (for link requirements)',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  url?: string;

  // For text submissions
  @ApiProperty({
    example: 'This is my written response...',
    description: 'Text content (for text requirements)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  textContent?: string;

  // Alias for textContent (more user-friendly)
  @ApiProperty({
    example: 'This is my written response...',
    description: 'Text content (alias for textContent)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  content?: string;

  // For ZIP submissions
  @ApiProperty({
    example: 'src/main.py',
    description: 'Entry point file (for ZIP requirements)',
    required: false,
  })
  @IsOptional()
  @IsString()
  entryPoint?: string;

  // Description for any submission type
  @ApiProperty({
    example: 'My submission description',
    description: 'Description of the submission',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}

// Main submission DTO for FormData
export class SubmitAssignmentFormDataDto {
  @ApiProperty({
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
    description: 'Course ID',
  })
  @IsNotEmpty()
  @IsUUID()
  courseId: string;

  @ApiProperty({
    example: 'module-1/lesson-1-2/testing-assignment-feature',
    description: 'Assignment content path within course',
  })
  @IsNotEmpty()
  @IsString()
  assignmentPath: string;

  @ApiProperty({
    example:
      '[{"requirementId":"req1756988627250","type":"file","fileName":"assignment.docx"},{"requirementId":"req1756989781000","type":"link","url":"https://github.com/user/repo"}]',
    description: 'JSON string of requirement submissions',
  })
  @IsNotEmpty()
  @IsString()
  requirementSubmissions: string; // JSON string because FormData

  @ApiProperty({
    example: '{"submissionNotes":"Additional notes","timeSpent":120}',
    description: 'JSON string of submission metadata',
    required: false,
  })
  @IsOptional()
  @IsString()
  metadata?: string; // JSON string
}

// Response DTOs
export class RequirementSubmissionResultDto {
  @ApiProperty({
    example: 'req1756988627250',
    description: 'Requirement ID',
  })
  requirementId: string;

  @ApiProperty({
    example: 'file',
    description: 'Requirement type',
  })
  type: string;

  @ApiProperty({
    example: 'success',
    description: 'Submission result',
    enum: ['success', 'error', 'warning'],
  })
  result: string;

  @ApiProperty({
    example: 'File uploaded successfully',
    description: 'Result message',
  })
  message: string;

  @ApiProperty({
    example: {
      fileName: 'assignment.docx',
      fileSize: 1024000,
      uploadUrl: 'https://storage.example.com/files/uuid.docx',
    },
    description: 'Submission details',
    required: false,
  })
  details?: any;
}

export class AssignmentSubmissionResponseDto {
  @ApiProperty({
    example: 'uuid-here',
    description: 'Assignment instance ID',
  })
  assignmentInstanceId: string;

  @ApiProperty({
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
    description: 'Course ID',
  })
  courseId: string;

  @ApiProperty({
    example: 'module-1/lesson-1-2/testing-assignment-feature',
    description: 'Assignment path',
  })
  assignmentPath: string;

  @ApiProperty({
    example: 'submitted',
    description: 'Submission status',
    enum: ['draft', 'submitted', 'graded', 'returned'],
  })
  status: string;

  @ApiProperty({
    example: '2025-01-20T10:30:00Z',
    description: 'Submission timestamp',
  })
  submittedAt: Date | null;

  @ApiProperty({
    example: {
      attemptNumber: 1,
      maxAttempts: 1,
      isLate: false,
      timeRemaining: 0,
    },
    description: 'Submission context',
  })
  submissionContext: {
    attemptNumber: number;
    maxAttempts: number;
    isLate: boolean;
    timeRemaining: number; // minutes
  };

  @ApiProperty({
    type: [RequirementSubmissionResultDto],
    description: 'Results for each requirement submission',
  })
  requirementResults: RequirementSubmissionResultDto[];

  @ApiProperty({
    example: {
      score: 85,
      feedback: 'Good work! Consider improving...',
      gradedAt: '2025-01-21T14:30:00Z',
    },
    description: 'Grading information',
    required: false,
  })
  grading?: {
    score?: number;
    feedback?: string;
    gradedAt?: Date;
    gradedBy?: string;
  };
}

export class AssignmentDetailsResponseDto {
  @ApiProperty({
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
    description: 'Course ID',
  })
  courseId: string;

  @ApiProperty({
    example: 'module-1/lesson-1-2/testing-assignment-feature',
    description: 'Assignment path',
  })
  assignmentPath: string;

  @ApiProperty({
    description: 'Assignment content and requirements',
    example: {
      type: 'assignment',
      totalMarks: 100,
      requirements: [
        {
          id: 'req1',
          type: 'file',
          marks: 50,
          description: 'Submit your assignment file',
        },
        {
          id: 'req2',
          type: 'link',
          marks: 50,
          description: 'Submit your GitHub repository link',
        },
      ],
      settings: {
        dueDate: '2025-02-01T23:59:59Z',
        maxAttempts: 1,
        allowLateSubmission: false,
      },
    },
  })
  assignment: any;

  @ApiProperty({
    type: [AssignmentSubmissionResponseDto],
    description: 'User submission history',
  })
  userSubmissions: AssignmentSubmissionResponseDto[];

  @ApiProperty({
    description: 'Submission statistics and status',
  })
  submissionStats: {
    totalSubmissions: number;
    submittedCount: number;
    gradedCount: number;
    maxAttempts: number;
    remainingAttempts: number;
    canSubmit: boolean;
    isLate: boolean;
  };
}
