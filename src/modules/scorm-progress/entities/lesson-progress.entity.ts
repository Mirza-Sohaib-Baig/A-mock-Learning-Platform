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

export enum LessonCompletionStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum ContentType {
  VIDEO = 'video',
  LECTURE = 'lecture',
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  DOCUMENT = 'document',
  INTERACTIVE = 'interactive',
  OTHER = 'other',
}

@Entity('lesson_progress')
@Index(['courseId'])
@Index(['userId'])
@Index(['lessonSlug'])
@Index(['completionStatus'])
@Index(['userId', 'courseId'])
@Index(['userId', 'courseId', 'lessonSlug'])
@Unique(['userId', 'courseId', 'lessonSlug'])
export class LessonProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'varchar', length: 255, name: 'lesson_slug' })
  lessonSlug: string;

  @Column({ type: 'varchar', length: 255, name: 'module_slug' })
  moduleSlug: string;

  @Column({ type: 'varchar', length: 255, name: 'lesson_title' })
  lessonTitle: string;

  @Column({
    type: 'enum',
    enum: LessonCompletionStatus,
    default: LessonCompletionStatus.NOT_STARTED,
    name: 'completion_status',
  })
  completionStatus: LessonCompletionStatus;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    name: 'progress_percentage',
    comment: 'Percentage completion (0-100)',
  })
  progressPercentage: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'time_spent',
    comment: 'Time spent in seconds',
  })
  timeSpent: number;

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
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'score',
    comment: 'Score achieved (if applicable)',
  })
  score: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'passing_score',
    comment: 'Minimum score required to pass',
  })
  passingScore: number;

  @Column({
    type: 'boolean',
    nullable: true,
    name: 'passed',
  })
  passed: boolean;

  @Column({
    type: 'int',
    default: 0,
    name: 'attempts_count',
    comment: 'Number of attempts (for quizzes/assessments)',
  })
  attemptsCount: number;

  @Column({
    type: 'text',
    nullable: true,
    name: 'bookmark',
    comment: 'Current position/bookmark in content',
  })
  bookmark: string;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'content_progress',
    comment: 'Detailed progress for individual content items',
  })
  contentProgress: {
    [contentPath: string]: {
      type: ContentType;
      completed: boolean;
      progressPercentage: number;
      timeSpent: number;
      lastAccessed: Date;
      metadata?: any;
    };
  };

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'scorm_data',
    comment: 'SCORM-specific tracking data',
  })
  scormData: {
    completionStatus?: string;
    successStatus?: string;
    progressMeasure?: number;
    suspendData?: string;
    lessonLocation?: string;
    sessionTime?: number;
    totalTime?: number;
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
