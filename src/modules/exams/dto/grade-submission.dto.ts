import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  ValidateNested,
  IsString,
  IsNumber,
  IsOptional,
  IsNotEmpty,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class QuestionGradeDto {
  @ApiProperty({
    description: 'Question ID from exam.problem.questions[].id',
    example: 'uuid-1',
  })
  @IsString()
  @IsNotEmpty()
  questionId: string;

  @ApiProperty({
    description: 'Marks awarded (0 to maxMarks)',
    example: 15,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  awardedMarks: number;

  @ApiProperty({
    description: 'Optional feedback for this question',
    example: 'Good understanding of the concept',
    required: false,
  })
  @IsString()
  @IsOptional()
  feedback?: string;
}

export class GradeSubmissionDto {
  @ApiProperty({
    description: 'Marks awarded for each question',
    type: [QuestionGradeDto],
    example: [
      {
        questionId: 'uuid-1',
        awardedMarks: 15,
        feedback: 'Good work',
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionGradeDto)
  questionGrades: QuestionGradeDto[];

  @ApiProperty({
    description: 'Optional overall feedback',
    example: 'Overall good performance, but needs improvement in section 2',
    required: false,
  })
  @IsString()
  @IsOptional()
  overallFeedback?: string;
}

export class GradeSubmissionResponseDto {
  @ApiProperty({ description: 'Instance ID' })
  instanceId: string;

  @ApiProperty({ description: 'Total score calculated from question marks' })
  score: number;

  @ApiProperty({ description: 'Percentage calculated (score / maxMarks * 100)' })
  percentage: number;

  @ApiProperty({ description: 'Whether percentage >= passingScore' })
  passed: boolean;

  @ApiProperty({ description: 'Status', enum: ['Graded'] })
  status: 'Graded';

  @ApiProperty({ description: 'Graded timestamp' })
  gradedAt: Date;

  @ApiProperty({ description: 'Overall feedback', nullable: true })
  feedback: string | null;
}

