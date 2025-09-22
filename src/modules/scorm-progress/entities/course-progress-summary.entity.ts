import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import {
  ScormCompletionStatus,
  ScormSuccessStatus,
} from './scorm-session.entity';

export enum ProgressCalculationMethod {
  EQUAL_WEIGHTING = 'equal_weighting',
  TIME_BASED = 'time_based',
  CONTENT_TYPE_WEIGHTED = 'content_type_weighted',
  CUSTOM = 'custom',
}

@Entity('course_progress_summary')
@Index(['courseId'])
@Index(['userId'])
@Index(['overallCompletionStatus'])
@Index(['userId', 'courseId'])
@Unique(['userId', 'courseId'])
export class CourseProgressSummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({
    type: 'enum',
    enum: ScormCompletionStatus,
    default: ScormCompletionStatus.NOT_ATTEMPTED,
    name: 'overall_completion_status',
  })
  overallCompletionStatus: ScormCompletionStatus;

  @Column({
    type: 'enum',
    enum: ScormSuccessStatus,
    default: ScormSuccessStatus.UNKNOWN,
    name: 'overall_success_status',
  })
  overallSuccessStatus: ScormSuccessStatus;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    name: 'overall_progress_percentage',
    comment: 'Overall course completion percentage (0-100)',
  })
  overallProgressPercentage: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: true,
    name: 'scorm_progress_measure',
    comment: 'SCORM progress measure (0-1)',
  })
  scormProgressMeasure: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'total_lessons',
  })
  totalLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'completed_lessons',
  })
  completedLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'in_progress_lessons',
  })
  inProgressLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'not_started_lessons',
  })
  notStartedLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'total_time_spent',
    comment: 'Total time spent in seconds',
  })
  totalTimeSpent: number;

  @Column({
    type: 'int',
    nullable: true,
    name: 'estimated_total_time',
    comment: 'Estimated total course time in seconds',
  })
  estimatedTotalTime: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'overall_score',
    comment: 'Overall course score if applicable',
  })
  overallScore: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'passing_score',
    comment: 'Minimum score required to pass course',
  })
  passingScore: number;

  @Column({
    type: 'boolean',
    nullable: true,
    name: 'passed',
  })
  passed: boolean;

  @Column({
    type: 'enum',
    enum: ProgressCalculationMethod,
    default: ProgressCalculationMethod.EQUAL_WEIGHTING,
    name: 'calculation_method',
  })
  calculationMethod: ProgressCalculationMethod;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'first_accessed',
  })
  firstAccessed: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'last_accessed',
  })
  lastAccessed: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'completed_at',
  })
  completedAt: Date;

  @Column({
    type: 'text',
    nullable: true,
    name: 'current_lesson_slug',
    comment: 'Current lesson user is on',
  })
  currentLessonSlug: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'suspend_data',
    comment: 'Course-level suspend data',
  })
  suspendData: string;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'lesson_completion_summary',
    comment: 'Summary of lesson completion statuses',
  })
  lessonCompletionSummary: {
    [lessonSlug: string]: {
      completionStatus: string;
      progressPercentage: number;
      timeSpent: number;
      lastAccessed: Date;
      completed: boolean;
    };
  };

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'content_type_progress',
    comment: 'Progress breakdown by content type',
  })
  contentTypeProgress: {
    video?: { completed: number; total: number; timeSpent: number };
    quiz?: { completed: number; total: number; averageScore: number };
    lecture?: { completed: number; total: number; timeSpent: number };
    assignment?: { completed: number; total: number; averageScore: number };
    document?: { completed: number; total: number; timeSpent: number };
    interactive?: { completed: number; total: number; timeSpent: number };
  };

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'scorm_tracking_data',
    comment: 'Additional SCORM tracking information',
  })
  scormTrackingData: {
    sessionCount?: number;
    activeSessions?: number;
    lastSessionId?: string;
    cmiData?: any;
  };

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'metadata',
  })
  metadata: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
