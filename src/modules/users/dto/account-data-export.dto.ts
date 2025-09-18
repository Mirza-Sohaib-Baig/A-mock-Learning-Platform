import { ApiProperty } from '@nestjs/swagger';

export class BasicUserInfoDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Username' })
  username: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Date created' })
  dateCreated: Date;

  @ApiProperty({ description: 'User status' })
  status: number;

  @ApiProperty({ description: 'User roles' })
  roles: string[];
}

export class ProfileDataDto {
  @ApiProperty({ description: 'Bio' })
  bio?: string | null;

  @ApiProperty({ description: 'LinkedIn URL' })
  linkedinUrl?: string | null;

  @ApiProperty({ description: 'Website URL' })
  websiteUrl?: string | null;

  @ApiProperty({ description: 'Portfolio URL' })
  portfolioUrl?: string | null;

  @ApiProperty({ description: 'Phone number' })
  phone?: string | null;

  @ApiProperty({ description: 'Skills and interests' })
  skillsAndInterests?: string[];

  @ApiProperty({ description: 'Career stage' })
  careerStage?: string;

  @ApiProperty({ description: 'Profile completion percentage' })
  completionPercentage: number;
}

export class CourseCompletionDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course description' })
  description?: string;

  @ApiProperty({ description: 'Course level' })
  level?: string;

  @ApiProperty({ description: 'Enrollment date' })
  enrolledAt: Date;

  @ApiProperty({ description: 'Progress percentage' })
  progressPercentage: number;

  @ApiProperty({ description: 'Last accessed date' })
  lastAccessed?: Date;

  @ApiProperty({ description: 'Completion status' })
  isCompleted: boolean;

  @ApiProperty({ description: 'Completion date' })
  completedAt?: Date;
}

export class CertificationDto {
  @ApiProperty({ description: 'Certification ID' })
  certificationId: string;

  @ApiProperty({ description: 'Certification title' })
  title: string;

  @ApiProperty({ description: 'Certification description' })
  description?: string;

  @ApiProperty({ description: 'Course title associated with certification' })
  courseTitle?: string;

  @ApiProperty({ description: 'Date earned' })
  earnedAt: Date;

  @ApiProperty({ description: 'PDF URL' })
  pdfUrl?: string;

  @ApiProperty({ description: 'Score achieved' })
  score?: number;
}

export class CareerObjectiveDto {
  @ApiProperty({ description: 'Objective title' })
  title: string;

  @ApiProperty({ description: 'Objective description' })
  description?: string;

  @ApiProperty({ description: 'Progress percentage' })
  progressPercentage: number;

  @ApiProperty({ description: 'Is completed' })
  isCompleted: boolean;

  @ApiProperty({ description: 'Created date' })
  createdAt: Date;
}

export class LearningGoalDto {
  @ApiProperty({ description: 'Goal title' })
  title: string;

  @ApiProperty({ description: 'Goal description' })
  description?: string;

  @ApiProperty({ description: 'Target date' })
  targetDate?: Date;

  @ApiProperty({ description: 'Is completed' })
  isCompleted: boolean;

  @ApiProperty({ description: 'Created date' })
  createdAt: Date;
}

export class EmploymentHistoryDto {
  @ApiProperty({ description: 'Company name' })
  companyName: string;

  @ApiProperty({ description: 'Job title' })
  jobTitle: string;

  @ApiProperty({ description: 'Start date' })
  startDate: Date;

  @ApiProperty({ description: 'End date' })
  endDate?: Date;

  @ApiProperty({ description: 'Job description' })
  description?: string;

  @ApiProperty({ description: 'Is current job' })
  isCurrent: boolean;
}

export class ExamResultDto {
  @ApiProperty({ description: 'Exam title' })
  examTitle: string;

  @ApiProperty({ description: 'Course title' })
  courseTitle: string;

  @ApiProperty({ description: 'Score achieved' })
  score: number;

  @ApiProperty({ description: 'Percentage' })
  percentage: number;

  @ApiProperty({ description: 'Passed status' })
  passed: boolean;

  @ApiProperty({ description: 'Date taken' })
  dateTaken: Date;
}

export class AccountDataExportDto {
  @ApiProperty({ description: 'Basic user information' })
  userInfo: BasicUserInfoDto;

  @ApiProperty({ description: 'Profile data' })
  profile: ProfileDataDto;

  @ApiProperty({ description: 'Completed and enrolled courses' })
  courses: CourseCompletionDto[];

  @ApiProperty({ description: 'Earned certifications' })
  certifications: CertificationDto[];

  @ApiProperty({ description: 'Career objectives' })
  careerObjectives: CareerObjectiveDto[];

  @ApiProperty({ description: 'Learning goals' })
  learningGoals: LearningGoalDto[];

  @ApiProperty({ description: 'Employment history' })
  employmentHistory: EmploymentHistoryDto[];

  @ApiProperty({ description: 'Exam results' })
  examResults: ExamResultDto[];

  @ApiProperty({ description: 'Export timestamp' })
  exportedAt: Date;

  @ApiProperty({ description: 'Total learning hours' })
  totalLearningHours?: number;

  @ApiProperty({ description: 'Total courses completed' })
  totalCoursesCompleted: number;

  @ApiProperty({ description: 'Total certifications earned' })
  totalCertificationsEarned: number;
}
