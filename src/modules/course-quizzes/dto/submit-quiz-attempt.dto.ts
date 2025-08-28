import { IsNotEmpty, IsUUID, IsArray, IsObject, ValidateNested, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class QuizQuestionAnswerDto {
  @ApiProperty({ example: 'uuid-here', description: 'Question library ID' })
  @IsNotEmpty()
  @IsUUID()
  questionLibraryId: string;

  @ApiProperty({ example: 1, description: 'Question order' })
  @IsNotEmpty()
  order: number;

  @ApiProperty({ 
    example: { answer: "A" }, 
    description: 'User answer to the question' 
  })
  @IsNotEmpty()
  @IsObject()
  userAnswer: any;

  @ApiProperty({ example: 30, description: 'Time spent on this question in seconds', required: false })
  @IsOptional()
  timeSpent?: number;
}

export class SubmitQuizAttemptDto {
  @ApiProperty({ example: 'uuid-here', description: 'Quiz attempt ID' })
  @IsNotEmpty()
  @IsUUID()
  attemptId: string;

  @ApiProperty({ 
    type: [QuizQuestionAnswerDto],
    description: 'Array of question answers' 
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionAnswerDto)
  answers: QuizQuestionAnswerDto[];

  @ApiProperty({ 
    example: {
      totalTimeSpent: 1800,
      completionReason: "user_submitted"
    }, 
    description: 'Additional attempt metadata', 
    required: false 
  })
  @IsOptional()
  @IsObject()
  metadata?: any;
} 