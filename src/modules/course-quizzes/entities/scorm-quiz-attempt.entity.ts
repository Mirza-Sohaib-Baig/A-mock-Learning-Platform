import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';

export enum ScormQuizAttemptStatus {
  STARTED = 'started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('scorm_quiz_attempts')
@Index(['courseId'])
@Index(['userId'])
@Index(['lessonSlug'])
@Index(['status'])
@Index(['userId', 'courseId', 'lessonSlug'])
export class ScormQuizAttempt {
  @PrimaryGeneratedColumn('uuid')
  attemptId: string;

  @Column({ type: 'uuid' })
  courseId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 255 })
  lessonSlug: string; // Links to lesson in course manifest

  @Column({ type: 'varchar', length: 255 })
  moduleSlug: string; // Links to module in course manifest

  @Column({ type: 'varchar', length: 255 })
  quizTitle: string; // Quiz title from manifest

  @Column({ type: 'varchar', length: 255 })
  scoId: string; // SCORM SCO ID from manifest

  @Column({ type: 'int', default: 1 })
  attemptNumber: number;

  @Column({
    type: 'enum',
    enum: ScormQuizAttemptStatus,
    default: ScormQuizAttemptStatus.STARTED,
  })
  status: ScormQuizAttemptStatus;

  @Column({ type: 'timestamp' })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  score: number; // SCORM score (0-100)

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  completionThreshold: number; // From manifest scorm.completion_threshold

  @Column({ type: 'boolean', nullable: true })
  passed: boolean; // Based on score vs completion threshold

  @Column({ type: 'int', nullable: true, comment: 'Time spent in minutes' })
  timeSpent: number;

  @Column({ type: 'jsonb', nullable: true })
  scormData: any; // SCORM-specific data (lesson_location, suspend_data, etc.)

  @Column({ type: 'jsonb', nullable: true })
  userResponses: any; // User's quiz responses if captured

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional attempt metadata

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Computed properties
  get isExpired(): boolean {
    // Add expiry logic if needed
    return false;
  }

  get isPassed(): boolean {
    if (this.score === null || this.completionThreshold === null) return false;
    return this.score >= this.completionThreshold;
  }
} 