import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsDateString,
  IsBoolean,
} from 'class-validator';
import { ExamStatus } from '../entities/exam.entity';

export class PublishExamDto {
  @ApiProperty({
    description: 'Status to set for the exam',
    enum: ExamStatus,
    example: ExamStatus.PUBLISHED,
  })
  @IsEnum(ExamStatus)
  status: ExamStatus;

  @ApiProperty({
    description: 'Schedule the exam for a later date',
    example: '2024-02-20T10:00:00Z',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  scheduledFor?: string;

  @ApiProperty({
    description: 'Whether to make the exam active immediately',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
} 