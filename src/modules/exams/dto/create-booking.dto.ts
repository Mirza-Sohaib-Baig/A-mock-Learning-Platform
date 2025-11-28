import {
  IsNotEmpty,
  IsUUID,
  IsOptional,
  IsObject,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateBookingDto {
  @ApiProperty({
    description: 'Course ID that the exam belongs to',
    example: '11111111-1111-1111-1111-111111111111',
  })
  @IsNotEmpty()
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Exam ID to book',
    example: 'e1111111-1111-1111-1111-111111111111',
  })
  @IsNotEmpty()
  @IsUUID()
  examId: string;

  @ApiPropertyOptional({
    description:
      'Timeslot ID to book (required for regular exams, optional for pre-assessments). Can be omitted, null, or empty string for pre-assessments.',
    example: 't1111111-1111-1111-1111-111111111111',
  })
  @Transform(({ value }) => {
    // Convert empty string or null to undefined so @IsOptional() skips validation
    if (value === '' || value === null) {
      return undefined;
    }
    return value;
  })
  @IsOptional()
  @ValidateIf(
    (o, value) => value !== undefined && value !== null && value !== '',
  )
  @IsUUID(undefined, {
    message: 'timeslotId must be a valid UUID when provided',
  })
  timeslotId?: string;

  @ApiPropertyOptional({
    description: 'Additional booking details (optional)',
    example: {
      specialRequirements: 'Extra time needed',
      notes: 'Student has accommodations',
    },
  })
  @IsOptional()
  @IsObject()
  bookingDetails?: Record<string, any>;
}
