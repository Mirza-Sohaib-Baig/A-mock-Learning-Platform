import { ApiProperty } from '@nestjs/swagger';

export class PastExamResponseDto {
  @ApiProperty({
    description: 'Booking ID',
    example: 'aa196599-9b32-421d-9560-0cd45d885b2f',
  })
  bookingId: string;

  @ApiProperty({
    description: 'Booking status',
    example: 'completed',
    enum: ['booked', 'cancelled', 'completed', 'no_show'],
  })
  status: string;

  @ApiProperty({
    description: 'When the booking was made',
    example: '2025-08-15T10:29:50.261Z',
  })
  bookingDate: Date;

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
      examCategory: 'proctored',
      duration: 120,
      maxAttempts: 3,
      instructions: 'Read all questions carefully',
    },
  })
  exam: {
    examId: string;
    title: string;
    description?: string;
    examCategory: string;
    examSubtype?: string | null;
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
      status: 'completed',
    },
  })
  timeslot: {
    timeslotId: string;
    date: string;
    startTime: string;
    endTime: string;
    status: string;
  };

  @ApiProperty({
    description: 'Additional computed fields for UI - Past exam specific',
    example: {
      questionCount: 50,
      canRetake: true,
      canViewResults: true,
      canBookAgain: false,
      daysSinceExam: 5,
      requiresOnlinePresence: true,
    },
  })
  computed: {
    questionCount?: number;
    canRetake: boolean;
    canViewResults: boolean;
    canBookAgain: boolean;
    daysSinceExam: number;
    requiresOnlinePresence: boolean;
  };
}
