import { ApiProperty } from '@nestjs/swagger';

export class ResumeCourseDtoResponse {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course description', required: false })
  description?: string;

  @ApiProperty({ description: 'Course image URL', required: false })
  imageUrl?: string;

  @ApiProperty({ description: 'Progress percentage', example: 65 })
  progressPercentage: number;

  @ApiProperty({ description: 'Last accessed date' })
  lastAccessed: Date;

  @ApiProperty({ description: 'Instructor name', required: false })
  instructorName?: string;

  @ApiProperty({ description: 'Course level', required: false })
  level?: string;

  @ApiProperty({ description: 'Course duration in hours', required: false })
  duration?: number;

  @ApiProperty({ description: 'Course delivery mode', required: false })
  deliveryMode?: string;

  @ApiProperty({ description: 'Course language', required: false })
  language?: string;

  @ApiProperty({ description: 'GitHub repository URL', required: false })
  githubRepoUrl?: string;

  @ApiProperty({ description: 'Course bucket URL', required: false })
  bucketUrl?: string;

  @ApiProperty({
    description: 'Course manifest/content structure',
    required: false,
  })
  manifest?: any;

  @ApiProperty({ description: 'Course creation date', required: false })
  dateCreated?: Date;

  @ApiProperty({ description: 'Course last updated date', required: false })
  updatedAt?: Date;

  @ApiProperty({ description: 'Instructor details', required: false })
  instructor?: {
    userId: string;
    firstName?: string;
    lastName?: string;
    email: string;
    profileImageUrl?: string;
  };

  @ApiProperty({ description: 'Enrollment details', required: false })
  enrollment?: {
    enrollmentId: string;
    enrollmentDate: Date;
    enrollmentStatus: string;
    completionDate?: Date;
  };

  @ApiProperty({
    description: 'Detailed progress information',
    required: false,
  })
  progressDetails?: {
    completedLessons?: number;
    totalLessons?: number;
    completedQuizzes?: number;
    totalQuizzes?: number;
    completedAssignments?: number;
    totalAssignments?: number;
    lastCompletedLesson?: string;
    currentModule?: string;
    nextLesson?: string;
  };

  @ApiProperty({
    description: 'Recent activity in this course',
    required: false,
  })
  recentActivity?: Array<{
    activityType: string;
    description: string;
    date: Date;
    durationMinutes: number;
  }>;
}

export class OverviewStatsDto {
  @ApiProperty({ description: 'Number of ongoing courses' })
  ongoingCourses: number;

  @ApiProperty({ description: 'Number of certificates earned' })
  certificatesEarned: number;

  @ApiProperty({ description: 'Number of completed courses' })
  completedCourses: number;

  @ApiProperty({ description: 'Total learning hours' })
  totalLearningHours: number;
}

export class ActivityDataPointDto {
  @ApiProperty({ description: 'Date of activity' })
  date: string;

  @ApiProperty({ description: 'Hours spent on activities' })
  hours: number;
}

export class ActivityHoursResponseDto {
  @ApiProperty({
    type: [ActivityDataPointDto],
    description: 'Activity data points',
  })
  data: ActivityDataPointDto[];

  @ApiProperty({ description: 'Total hours in the period' })
  totalHours: number;

  @ApiProperty({ description: 'Average daily hours' })
  averageDailyHours: number;
}

export class EnrolledCourseDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course image URL', required: false })
  imageUrl?: string;

  @ApiProperty({ description: 'Progress percentage' })
  progressPercentage: number;

  @ApiProperty({ description: 'Enrollment date' })
  enrollmentDate: Date;

  @ApiProperty({ description: 'Enrollment status' })
  status: string;

  @ApiProperty({ description: 'Instructor name', required: false })
  instructorName?: string;

  @ApiProperty({ description: 'Course level', required: false })
  level?: string;

  @ApiProperty({ description: 'Course duration in hours', required: false })
  duration?: number;
}

export class AssignmentDto {
  @ApiProperty({ description: 'Assignment ID' })
  assignmentId: string;

  @ApiProperty({ description: 'Assignment title' })
  title: string;

  @ApiProperty({ description: 'Assignment description', required: false })
  description?: string;

  @ApiProperty({ description: 'Due date', required: false })
  dueDate?: Date;

  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  courseName: string;

  @ApiProperty({ description: 'Course level', required: false })
  level?: string;

  @ApiProperty({ description: 'Assignment category (pending/completed)' })
  category: string;

  @ApiProperty({ description: 'Completion percentage', required: false })
  completionPercentage?: number;

  @ApiProperty({ description: 'Assignment status', required: false })
  status?: string;

  @ApiProperty({ description: 'Submission date', required: false })
  submissionDate?: Date;

  @ApiProperty({ description: 'Score received', required: false })
  score?: number;
}

export class WebinarDto {
  @ApiProperty({ description: 'Webinar ID' })
  webinarId: string;

  @ApiProperty({ description: 'Webinar title' })
  title: string;

  @ApiProperty({ description: 'Webinar description', required: false })
  description?: string;

  @ApiProperty({ description: 'Scheduled date and time' })
  scheduledDate: Date;

  @ApiProperty({ description: 'Duration in minutes' })
  duration: number;

  @ApiProperty({ description: 'Instructor name' })
  instructorName: string;

  @ApiProperty({ description: 'Meeting link', required: false })
  meetingLink?: string;

  @ApiProperty({ description: 'Webinar image URL', required: false })
  imageUrl?: string;

  @ApiProperty({ description: 'Available slots' })
  availableSlots: number;

  @ApiProperty({
    description: 'Registration status (if user is registered)',
    required: false,
  })
  registrationStatus?: string;
}

export class LearnerDashboardResponseDto {
  @ApiProperty({
    type: ResumeCourseDtoResponse,
    description: 'Current course being studied',
    required: false,
  })
  resumeCourse?: ResumeCourseDtoResponse;

  @ApiProperty({ type: OverviewStatsDto, description: 'Overview statistics' })
  overview: OverviewStatsDto;

  @ApiProperty({
    type: ActivityHoursResponseDto,
    description: 'Activity hours data',
  })
  activityHours: ActivityHoursResponseDto;

  @ApiProperty({
    type: [EnrolledCourseDto],
    description: 'List of enrolled courses',
  })
  enrolledCourses: EnrolledCourseDto[];

  @ApiProperty({ type: [AssignmentDto], description: 'List of assignments' })
  assignments: AssignmentDto[];

  @ApiProperty({ type: [WebinarDto], description: 'List of upcoming webinars' })
  webinars: WebinarDto[];
}
