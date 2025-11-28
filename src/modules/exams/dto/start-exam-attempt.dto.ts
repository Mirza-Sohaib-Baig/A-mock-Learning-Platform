import { IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StartExamAttemptDto {
  @ApiProperty({
    description: 'Optional booking ID for proctored exams with timeslots',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  bookingId?: string;
}
