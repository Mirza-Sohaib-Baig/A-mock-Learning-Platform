import { ApiProperty } from '@nestjs/swagger';

export class AssignedEventDto {
  @ApiProperty({ description: 'Event ID' })
  id: string;

  @ApiProperty({ description: 'Event title' })
  title: string;

  @ApiProperty({ description: 'Event description', required: false })
  description?: string | null;

  @ApiProperty({ description: 'Event type' })
  type: string;

  @ApiProperty({ description: 'Event start time' })
  startTime: Date;

  @ApiProperty({ description: 'Event end time' })
  endTime: Date;

  @ApiProperty({ description: 'Event status' })
  status: string;

  @ApiProperty({ description: 'Event format' })
  format: string;

  @ApiProperty({ description: 'Event visibility' })
  visibility: string;

  @ApiProperty({ description: 'Meeting link', required: false })
  meetingLink?: string | null;

  @ApiProperty({ description: 'Event image URL', required: false })
  imageUrl?: string | null;
}

export class TotalStudentsTaughtDto {
  @ApiProperty({
    description:
      'Total number of unique students who have completed courses assigned to the instructor',
  })
  total: number;
}

export class AssignedCourseDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string | null;

  @ApiProperty({ description: 'Course description', required: false })
  description?: string | null;

  @ApiProperty({ description: 'Course duration', required: false })
  duration?: number | null;

  @ApiProperty({ description: 'Course image URL', required: false })
  imageUrl?: string | null;

  @ApiProperty({ description: 'Number of modules in the course', required: false })
  modulesCount?: number;

  @ApiProperty({ description: 'Number of lessons in the course', required: false })
  lessonsCount?: number;
}

export class TotalAssignedCoursesDto {
  @ApiProperty({
    description: 'Total number of courses assigned to the instructor',
  })
  total: number;

  @ApiProperty({
    description: 'List of courses assigned to the instructor',
    type: [AssignedCourseDto],
  })
  courses: AssignedCourseDto[];
}

export class ActiveLearnersDto {
  @ApiProperty({
    description:
      'Total number of active learners currently enrolled in instructor\'s courses',
  })
  total: number;
}

export class AssignedEventsDto {
  @ApiProperty({
    description: 'Total number of events assigned to the instructor',
  })
  total: number;

  @ApiProperty({
    description: 'List of events assigned to the instructor',
    type: [AssignedEventDto],
  })
  events: AssignedEventDto[];
}

export class InstructorDashboardResponseDto {
  @ApiProperty({ description: 'Total students taught statistics' })
  totalStudentsTaught: TotalStudentsTaughtDto;

  @ApiProperty({ description: 'Total assigned courses statistics' })
  totalAssignedCourses: TotalAssignedCoursesDto;

  @ApiProperty({ description: 'Active learners statistics' })
  activeLearners: ActiveLearnersDto;

  @ApiProperty({ description: 'Assigned events statistics' })
  assignedEvents: AssignedEventsDto;
}

/** Query params for GET instructor/learners */
export class InstructorLearnersQueryDto {
  @ApiProperty({
    description: 'Filter by learner status: active, inactive, or all (default)',
    enum: ['active', 'inactive', 'all'],
    required: false,
    default: 'all',
  })
  status?: 'active' | 'inactive' | 'all';
}

/** Single learner in instructor/coach learners list */
export class InstructorLearnerItemDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Full name (firstName + lastName)' })
  name: string;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({
    description: 'Course titles the learner is enrolled in (under this instructor/coach)',
    type: [String],
    example: ['Introduction to TypeScript', 'Advanced React'],
  })
  enrolledCourses: string[];

  @ApiProperty({
    description: 'Last activity timestamp',
    nullable: true,
    example: '2026-02-12T10:30:00Z',
  })
  lastActive: Date | null;

  @ApiProperty({
    description: 'Account status: active (1) or inactive (0)',
    enum: ['active', 'inactive'],
    example: 'active',
  })
  status: 'active' | 'inactive';
}

export class InstructorLearnersResponseDto {
  @ApiProperty({
    description: 'List of learners (enrolled in courses where current user is instructor or coach)',
    type: [InstructorLearnerItemDto],
  })
  learners: InstructorLearnerItemDto[];
}

