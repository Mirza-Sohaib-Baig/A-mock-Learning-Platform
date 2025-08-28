import { IsNotEmpty, IsUUID, IsOptional, IsNumber, IsObject, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CompleteScormQuizAttemptDto {
  @ApiProperty({ example: 'uuid-here', description: 'Quiz attempt ID' })
  @IsNotEmpty()
  @IsUUID()
  attemptId: string;

  @ApiProperty({ example: 85.5, description: 'SCORM score (0-100)', required: false })
  @IsOptional()
  @IsNumber()
  score?: number;

  @ApiProperty({ example: 0.8, description: 'Completion threshold from manifest', required: false })
  @IsOptional()
  @IsNumber()
  completionThreshold?: number;

  @ApiProperty({ example: true, description: 'Whether the quiz was passed', required: false })
  @IsOptional()
  @IsBoolean()
  passed?: boolean;

  @ApiProperty({ example: 25, description: 'Time spent in minutes', required: false })
  @IsOptional()
  @IsNumber()
  timeSpent?: number;

  @ApiProperty({ 
    example: {
      lesson_location: "question_3",
      suspend_data: "user_progress_data",
      lesson_status: "completed",
      lesson_mode: "normal"
    }, 
    description: 'SCORM-specific data', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  scormData?: any;

  @ApiProperty({ 
    example: {
      question_1: { answer: "A", correct: true },
      question_2: { answer: "B", correct: false },
      question_3: { answer: "C", correct: true }
    }, 
    description: 'User quiz responses if captured', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  userResponses?: any;

  @ApiProperty({ 
    example: {
      completionReason: "user_finished",
      totalQuestions: 10,
      correctAnswers: 8
    }, 
    description: 'Additional attempt metadata', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  metadata?: any;
} 