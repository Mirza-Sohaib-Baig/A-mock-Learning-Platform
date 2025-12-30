import {
  IsUUID,
  IsEnum,
  IsString,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CaseFlagType } from '../entities/case.entity';

export class CreateCaseDto {
  @ApiProperty({
    description: 'ID of the learner for this case',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4', { message: 'Learner ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Learner ID is required' })
  learnerId: string;

  @ApiProperty({
    description: 'ID of the course related to this case',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID('4', { message: 'Course ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Course ID is required' })
  courseId: string;

  @ApiProperty({
    description: 'Type of flag for this case',
    enum: CaseFlagType,
    example: CaseFlagType.ATTENDANCE_ISSUE,
  })
  @IsEnum(CaseFlagType, { message: 'Flag type must be a valid enum value' })
  @IsNotEmpty({ message: 'Flag type is required' })
  flagType: CaseFlagType;

  @ApiProperty({
    description: 'ID of the coach assigned to handle this case',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsUUID('4', { message: 'Assigned to ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Assigned to is required' })
  assignedTo: string;

  @ApiProperty({
    description: 'Description of the case',
    example: 'Learner has missed 3 consecutive classes',
  })
  @IsString({ message: 'Description must be a string' })
  @IsNotEmpty({ message: 'Description is required' })
  description: string;
}

