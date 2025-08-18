import { IsNotEmpty, IsUUID, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({
    description: 'Course ID that the exam belongs to',
    example: '11111111-1111-1111-1111-111111111111'
  })
  @IsNotEmpty()
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Exam ID to book',
    example: 'e1111111-1111-1111-1111-111111111111'
  })
  @IsNotEmpty()
  @IsUUID()
  examId: string;

  @ApiProperty({
    description: 'Timeslot ID to book',
    example: 't1111111-1111-1111-1111-111111111111'
  })
  @IsNotEmpty()
  @IsUUID()
  timeslotId: string;

  @ApiPropertyOptional({
    description: 'Additional booking details (optional)',
    example: { 'specialRequirements': 'Extra time needed', 'notes': 'Student has accommodations' }
  })
  @IsOptional()
  @IsObject()
  bookingDetails?: Record<string, any>;
}


