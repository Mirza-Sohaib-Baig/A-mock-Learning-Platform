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

export enum ScormCompletionStatus {
  NOT_ATTEMPTED = 'not attempted',
  INCOMPLETE = 'incomplete',
  COMPLETED = 'completed',
  BROWSED = 'browsed',
  UNKNOWN = 'unknown',
}

export enum ScormSuccessStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  UNKNOWN = 'unknown',
}

export enum ScormSessionStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  TERMINATED = 'terminated',
}

@Entity('scorm_sessions')
@Index(['courseId'])
@Index(['userId'])
@Index(['scoId'])
@Index(['sessionStatus'])
@Index(['userId', 'courseId', 'scoId'])
@Unique(['userId', 'courseId', 'scoId', 'sessionId'])
export class ScormSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, name: 'session_id' })
  sessionId: string; // SCORM session identifier

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'varchar', length: 255, name: 'sco_id' })
  scoId: string; // SCORM SCO (Sharable Content Object) ID

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'lesson_slug' })
  lessonSlug: string;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'module_slug' })
  moduleSlug: string;

  @Column({
    type: 'enum',
    enum: ScormSessionStatus,
    default: ScormSessionStatus.ACTIVE,
    name: 'session_status',
  })
  sessionStatus: ScormSessionStatus;

  @Column({
    type: 'enum',
    enum: ScormCompletionStatus,
    default: ScormCompletionStatus.NOT_ATTEMPTED,
    name: 'completion_status',
  })
  completionStatus: ScormCompletionStatus;

  @Column({
    type: 'enum',
    enum: ScormSuccessStatus,
    default: ScormSuccessStatus.UNKNOWN,
    name: 'success_status',
  })
  successStatus: ScormSuccessStatus;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: true,
    name: 'progress_measure',
    comment: 'Progress measure between 0 and 1',
  })
  progressMeasure: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'score_scaled',
    comment: 'Scaled score between -1 and 1',
  })
  scoreScaled: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'score_raw',
  })
  scoreRaw: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'score_min',
  })
  scoreMin: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'score_max',
  })
  scoreMax: number;

  @Column({
    type: 'int',
    nullable: true,
    name: 'session_time',
    comment: 'Session time in seconds',
  })
  sessionTime: number;

  @Column({
    type: 'int',
    nullable: true,
    name: 'total_time',
    comment: 'Total time spent in seconds',
  })
  totalTime: number;

  @Column({
    type: 'text',
    nullable: true,
    name: 'lesson_location',
    comment: 'Bookmark/location within the content',
  })
  lessonLocation: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'suspend_data',
    comment: 'SCORM suspend data up to 4096KB',
  })
  suspendData: string;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'lesson_mode',
    default: 'normal',
  })
  lessonMode: string;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'credit',
    default: 'credit',
  })
  credit: string;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'entry',
  })
  entry: string;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'exit',
  })
  exit: string;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'interactions',
    comment: 'SCORM interaction data',
  })
  interactions: any;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'objectives',
    comment: 'SCORM learning objectives',
  })
  objectives: any;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'comments_from_learner',
  })
  commentsFromLearner: any;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'comments_from_lms',
  })
  commentsFromLms: any;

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

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'last_accessed',
  })
  lastAccessed: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
