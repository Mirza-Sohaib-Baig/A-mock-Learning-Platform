import {
  IsUUID,
  IsString,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
    description: 'ID of the flag type for this case',
    example: '123e4567-e89b-12d3-a456-426614174003',
  })
  @IsUUID('4', { message: 'Flag type ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Flag type ID is required' })
  flagTypeId: string;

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

