import { ApiProperty } from '@nestjs/swagger';
import { RecurrenceType, DayOfWeek } from '../entities/scheduled-course.entity';
import { SessionStatus } from '../entities/course-session.entity';

export class DayScheduleResponseDto {
  @ApiProperty({ example: '09:00', description: 'Start time' })
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'End time' })
  endTime: string;
}

export class CourseSessionResponseDto {
  @ApiProperty({ example: 'uuid-here', description: 'Session ID' })
  sessionId: string;

  @ApiProperty({ example: '2024-01-15', description: 'Session date' })
  sessionDate: string;

  @ApiProperty({ example: '09:00', description: 'Start time' })
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'End time' })
  endTime: string;

  @ApiProperty({
    example: SessionStatus.SCHEDULED,
    description: 'Session status',
    enum: SessionStatus,
  })
  status: SessionStatus;

  @ApiProperty({
    example: 'https://meet.example.com/abc123',
    description: 'Meeting link',
    required: false,
  })
  meetingLink?: string;

  @ApiProperty({
    example: 'Meeting ID: 123 456 789',
    description: 'Meeting details',
    required: false,
  })
  meetingId?: string;

  @ApiProperty({
    example: '123456',
    description: 'Meeting passcode',
    required: false,
  })
  passcode?: string;
}

export class ScheduledCourseResponseDto {
  @ApiProperty({ example: 'uuid-here', description: 'Scheduled course ID' })
  scheduledCourseId: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Course ID',
    required: false,
  })
  courseId: string | null;

  @ApiProperty({
    example: 'Advanced JavaScript Course',
    description: 'Course name',
  })
  courseName: string;

  @ApiProperty({ example: 'uuid-here', description: 'Instructor ID' })
  instructorId: string;

  @ApiProperty({ example: 'John Doe', description: 'Instructor name' })
  instructorName?: string;

  @ApiProperty({ example: '2024-01-15', description: 'Start date' })
  startDate: string;

  @ApiProperty({ example: '2024-03-15', description: 'End date' })
  endDate: string;

  @ApiProperty({
    example: RecurrenceType.WEEKLY,
    description: 'Recurrence pattern',
    enum: RecurrenceType,
  })
  recurrence: RecurrenceType;

  @ApiProperty({
    example: { monday: { startTime: '09:00', endTime: '17:00' } },
    description: 'Day schedules',
    type: 'object',
    additionalProperties: true,
  })
  daySchedules: {
    [key in DayOfWeek]?: DayScheduleResponseDto;
  };

  @ApiProperty({
    example: '2024-01-01T09:00:00Z',
    description: 'Registration start date',
    required: false,
  })
  registrationStartDate?: string;

  @ApiProperty({
    example: '2024-01-10T17:00:00Z',
    description: 'Registration end date',
    required: false,
  })
  registrationEndDate?: string;

  @ApiProperty({
    example: 8,
    description: 'Total course duration in weeks',
    required: false,
  })
  totalCourseDurationWeeks?: number | null;

  @ApiProperty({
    example: true,
    description: 'Whether the scheduled course is active',
  })
  isActive: boolean;

  @ApiProperty({
    example: '2024-01-01T00:00:00Z',
    description: 'Creation date',
  })
  createdAt: string;

  @ApiProperty({
    example: '2024-01-01T00:00:00Z',
    description: 'Last update date',
  })
  updatedAt: string;

  @ApiProperty({
    type: [CourseSessionResponseDto],
    description: 'Generated sessions',
    required: false,
  })
  sessions?: CourseSessionResponseDto[];
}
