import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class SubmitExamDto {
  @ApiProperty({
    description: 'Whether user is force submitting (time expired)',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isForceSubmit?: boolean;

  @ApiProperty({
    description: 'Final confirmation from user',
    example: true,
  })
  @IsBoolean()
  confirmed: boolean;
}

export class ExamResultResponseDto {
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
    },
  })
  exam: {
    examId: string;
    title: string;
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
    description: 'User information',
    example: {
      userId: 'user-uuid-here',
      firstName: 'John',
      lastName: 'Doe',
      username: 'john_doe',
    },
  })
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    username: string;
  };

  @ApiProperty({
    description: 'Exam results',
    example: {
      score: 85.5,
      percentage: 85.5,
      passed: true,
      totalQuestions: 5,
      correctAnswers: 4,
      timeSpent: 45,
      submittedAt: '2025-08-15T11:15:00Z',
    },
  })
  result: {
    score: number;
    percentage: number;
    passed: boolean;
    totalQuestions: number;
    correctAnswers: number;
    timeSpent: number;
    submittedAt: Date;
    feedback?: string;
  };

  @ApiProperty({
    description: 'Next actions available to user',
    example: {
      canRetake: true,
      remainingAttempts: 2,
      canViewAnswers: false,
      bookingId: 'booking-uuid-here',
    },
  })
  nextActions: {
    canRetake: boolean;
    remainingAttempts: number;
    canViewAnswers: boolean;
    bookingId?: string;
  };
}
