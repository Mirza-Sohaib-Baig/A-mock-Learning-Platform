import { ApiProperty } from '@nestjs/swagger';

export class UserBookingResponseDto {
  @ApiProperty({
    description: 'Booking ID',
    example: 'abc-123',
  })
  bookingId: string;

  @ApiProperty({
    description: 'Booking status',
    example: 'booked',
    enum: ['booked', 'cancelled', 'completed', 'no_show'],
  })
  status: string;

  @ApiProperty({
    description: 'When the booking was made',
    example: '2025-11-21T10:00:00Z',
  })
  bookingDate: string;

  @ApiProperty({
    description: 'Total number of questions in the exam',
    example: 25,
  })
  questionCount: number;

  @ApiProperty({
    description:
      'Whether user can start the exam now (exam time has started but not ended)',
    example: false,
  })
  canStart: boolean;

  @ApiProperty({
    description:
      'Whether user can cancel the booking (typically if > 1 day away)',
    example: true,
  })
  canCancel: boolean;

  @ApiProperty({
    description:
      'Whether user can reschedule the booking (typically if > 1 day away)',
    example: true,
  })
  canReschedule: boolean;

  @ApiProperty({
    description: 'Number of days until exam starts (0 if today or past)',
    example: 5,
  })
  daysUntilExam: number;

  @ApiProperty({
    description:
      'Whether exam requires online presence (true for "proctored" examType)',
    example: true,
  })
  requiresOnlinePresence: boolean;

  @ApiProperty({
    description: 'Course information',
    example: {
      courseId: 'b1759a1b-10ba-4c29-92b4-24719c74fc53',
      title: 'Database Design Principles',
    },
  })
  course: {
    courseId: string;
    title: string;
    imageUrl?: string;
  };

  @ApiProperty({
    description: 'Exam information',
    example: {
      examId: 'd8b7f828-20cb-4370-8a45-18a28d1e89d1',
      title: 'Entity relationship diagram',
      examType: 'proctored',
      duration: 120,
      maxAttempts: 3,
      instructions: 'Read all questions carefully',
    },
  })
  exam: {
    examId: string;
    title: string;
    description?: string;
    examType: string;
    examCategory: string;
    duration: number;
    maxAttempts: number;
    instructions?: string;
    passingScore: number;
  };

  @ApiProperty({
    description: 'Timeslot information',
    example: {
      timeslotId: 'e32fbd45-1efd-4e83-bbd5-2c31f75cc79f',
      date: '2025-08-25',
      startTime: '10:00',
      endTime: '12:00',
      status: 'available',
    },
    required: false,
  })
  timeslot: {
    timeslotId: string;
    date: string;
    startTime: string;
    endTime: string;
    status: string;
  } | null;
}
