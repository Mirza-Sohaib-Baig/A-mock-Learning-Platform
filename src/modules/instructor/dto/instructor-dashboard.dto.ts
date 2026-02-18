import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn, IsUUID } from 'class-validator';
import { EnrolledCourseDto } from '../../learner/dto/learner-dashboard-response.dto';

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

// --- My Learner module (single learner KPIs) ---

export class InstructorMyLearnerQueryDto {
  @ApiProperty({
    description: 'Learner user ID (required)',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsString()
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Filter by specific course ID (optional)',
    required: false,
    example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
  })
  @IsOptional()
  @IsUUID()
  courseId?: string;

  @ApiProperty({
    description: 'Date range preset: all (no filter), last7Days, currentMonth, or custom',
    enum: ['all', 'last7Days', 'currentMonth', 'custom'],
    required: false,
    default: 'currentMonth',
  })
  @IsOptional()
  @IsIn(['all', 'last7Days', 'currentMonth', 'custom'])
  dateRange?: 'all' | 'last7Days' | 'currentMonth' | 'custom';

  @ApiProperty({
    description: 'Start date (required when dateRange=custom), ISO date string',
    required: false,
    example: '2026-02-01',
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({
    description: 'End date (required when dateRange=custom), ISO date string',
    required: false,
    example: '2026-02-28',
  })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class AttendanceRateDto {
  @ApiProperty({ description: 'Total scheduled sessions held in the period' })
  totalScheduledSessions: number;

  @ApiProperty({
    description: 'Sessions attended by the learner (requires attendance tracking when implemented)',
  })
  attendedSessions: number;

  @ApiProperty({
    description: 'Attendance rate percentage (0-100)',
    example: 85.5,
  })
  attendanceRatePercentage: number;
}

export class QuizItemDto {
  @ApiProperty({ description: 'Score (percentage or raw)' })
  score: number;

  @ApiProperty({
    description: 'When the quiz was completed (ISO date-time)',
    nullable: true,
  })
  completedAt: string | null;

  @ApiProperty({
    description: 'Last accessed time (ISO date-time)',
    nullable: true,
  })
  lastAccessed: string | null;

  @ApiProperty({
    description: 'Time spent in hours (0.0 when null)',
    example: 0.25,
  })
  timeSpentHours: number;

  @ApiProperty({ description: 'Lesson slug', nullable: true })
  lessonSlug: string | null;

  @ApiProperty({ description: 'Course ID', nullable: true })
  courseId: string | null;
}

export class AssignmentItemDto {
  @ApiProperty({ description: 'Score (percentage or raw)' })
  score: number;

  @ApiProperty({
    description: 'When the assignment was completed (ISO date-time)',
    nullable: true,
  })
  completedAt: string | null;

  @ApiProperty({
    description: 'Last accessed time (ISO date-time)',
    nullable: true,
  })
  lastAccessed: string | null;

  @ApiProperty({
    description: 'Time spent in hours (0.0 when null)',
    example: 0.0,
  })
  timeSpentHours: number;

  @ApiProperty({ description: 'Lesson slug', nullable: true })
  lessonSlug: string | null;

  @ApiProperty({ description: 'Course ID', nullable: true })
  courseId: string | null;
}

export class AssessmentScoresDto {
  @ApiProperty({
    description: 'Average score for completed quizzes (percentage)',
    nullable: true,
  })
  averageQuizScore: number | null;

  @ApiProperty({
    description: 'Average score for completed assignments (percentage)',
    nullable: true,
  })
  averageAssignmentScore: number | null;

  @ApiProperty({
    description: 'Class/course average for quizzes (for comparison)',
    nullable: true,
  })
  classAverageQuizScore: number | null;

  @ApiProperty({
    description: 'Class/course average for assignments (for comparison)',
    nullable: true,
  })
  classAverageAssignmentScore: number | null;

  @ApiProperty({
    description: 'Individual vs class: above, at, or below class average (quiz)',
    enum: ['above', 'at', 'below', 'no_data'],
    nullable: true,
  })
  quizPerformanceVsClass?: 'above' | 'at' | 'below' | 'no_data';

  @ApiProperty({
    description: 'Individual vs class: above, at, or below class average (assignment)',
    enum: ['above', 'at', 'below', 'no_data'],
    nullable: true,
  })
  assignmentPerformanceVsClass?: 'above' | 'at' | 'below' | 'no_data';

  @ApiProperty({
    description: 'List of completed quizzes with score and when (completedAt/lastAccessed/timeSpent)',
    type: [QuizItemDto],
  })
  quizzes: QuizItemDto[];

  @ApiProperty({
    description: 'List of completed assignments with score and when (completedAt/lastAccessed/timeSpent)',
    type: [AssignmentItemDto],
  })
  assignments: AssignmentItemDto[];
}

export class ActivityTrackingDto {
  @ApiProperty({
    description: 'Total active hours (time spent in classroom/course modules) in the selected period',
    example: 12.5,
  })
  activeHours: number;

  @ApiProperty({
    description: 'Breakdown by course (when not filtering by single course)',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        courseId: { type: 'string' },
        courseTitle: { type: 'string' },
        hours: { type: 'number' },
      },
    },
    required: false,
  })
  byCourse?: Array<{ courseId: string; courseTitle: string; hours: number }>;
}

export class InstructorMyLearnerResponseDto {
  @ApiProperty({ description: 'Learner user ID' })
  userId: string;

  @ApiProperty({
    description: 'Date range applied (computed from query)',
    example: { start: '2026-02-01', end: '2026-02-28' },
  })
  dateRange: { start: string; end: string };

  @ApiProperty({ description: 'Course filter applied (if any)' })
  courseIdFilter: string | null;

  @ApiProperty({ description: 'Attendance rate KPI' })
  attendanceRate: AttendanceRateDto;

  @ApiProperty({ description: 'Assessment scores KPI' })
  assessmentScores: AssessmentScoresDto;

  @ApiProperty({ description: 'Activity tracking (active hours) KPI' })
  activityTracking: ActivityTrackingDto;

  @ApiProperty({
    description:
      'Number of assignments that are neither submitted nor graded (not started or draft/returned)',
  })
  assignmentsPending: number;

  @ApiProperty({
    description: 'Number of assignments submitted (awaiting grading) for this learner',
  })
  assignmentsSubmitted: number;

  @ApiProperty({
    description: 'Number of assignments graded for this learner',
  })
  assignmentsGraded: number;

  @ApiProperty({
    description: 'Enrolled courses for this learner (same as GET /learner/dashboard/enrolled-courses)',
    type: [EnrolledCourseDto],
  })
  enrolledCourses: EnrolledCourseDto[];
}

