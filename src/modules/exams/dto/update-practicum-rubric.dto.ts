import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsNumber,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

export class UpdatePracticumRubricDto {
  @ApiProperty({
    description: 'Rubric title',
    example: 'Code Quality and Functionality Rubric',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Rubric criteria with points',
    example: {
      functionality: {
        maxPoints: 40,
        criteria: 'Code works correctly and handles edge cases'
      },
      codeQuality: {
        maxPoints: 30,
        criteria: 'Clean, readable, and well-structured code'
      },
      documentation: {
        maxPoints: 20,
        criteria: 'Clear comments and documentation'
      },
      efficiency: {
        maxPoints: 10,
        criteria: 'Optimal algorithm and performance'
      }
    },
  })
  @IsObject()
  criteria: Record<string, {
    maxPoints: number;
    criteria: string;
  }>;

  @ApiProperty({
    description: 'Total points for the rubric',
    example: 100,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  totalPoints: number;

  @ApiProperty({
    description: 'Grading instructions',
    example: 'Grade each criterion independently and sum the points',
    required: false,
  })
  @IsString()
  @IsOptional()
  instructions?: string;
} 