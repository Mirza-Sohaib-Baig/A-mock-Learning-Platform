import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  ValidateNested,
  IsString,
  IsNumber,
  IsOptional,
  IsNotEmpty,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RequirementGradeDto {
  @ApiProperty({
    description: 'Requirement ID from assignment.requirements[].id',
    example: 'req1756988627250',
  })
  @IsString()
  @IsNotEmpty()
  requirementId: string;

  @ApiProperty({
    description: 'Marks awarded (0 to maxMarks)',
    example: 45,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  awardedMarks: number;

  @ApiProperty({
    description: 'Optional feedback for this requirement',
    example: 'Good code structure, but missing error handling. -5 marks',
    required: false,
  })
  @IsString()
  @IsOptional()
  feedback?: string;
}

export class GradeAssignmentDto {
  @ApiProperty({
    description: 'Marks awarded for each requirement',
    type: [RequirementGradeDto],
    example: [
      {
        requirementId: 'req1756988627250',
        awardedMarks: 45,
        feedback: 'Good code structure, but missing error handling.',
      },
      {
        requirementId: 'req1756989781000',
        awardedMarks: 30,
        feedback: 'Repository link works correctly. Full marks.',
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequirementGradeDto)
  requirementGrades: RequirementGradeDto[];

  @ApiProperty({
    description: 'Optional overall feedback',
    example: 'Overall good submission. The code works well but could benefit from better error handling.',
    required: false,
  })
  @IsString()
  @IsOptional()
  overallFeedback?: string;
}

export class GradeAssignmentResponseDto {
  @ApiProperty({ description: 'Instance ID' })
  instanceId: string;

  @ApiProperty({ description: 'Total score calculated from requirement marks' })
  score: number;

  @ApiProperty({ description: 'Percentage calculated (score / totalMarks * 100)' })
  percentage: number;

  @ApiProperty({ description: 'Status', enum: ['graded'] })
  status: 'graded';

  @ApiProperty({ description: 'Graded timestamp' })
  gradedAt: Date;

  @ApiProperty({ description: 'Overall feedback', nullable: true })
  overallFeedback: string | null;

  @ApiProperty({ description: 'Requirement grades' })
  requirementGrades: Array<{
    requirementId: string;
    maxMarks: number;
    awardedMarks: number;
    feedback: string | null;
  }>;
}



