import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { CourseQuiz } from './course-quiz.entity';
import { CourseQuizQuestionAttempt } from './course-quiz-question-attempt.entity';

export enum CourseQuizAttemptStatus {
  STARTED = 'started',
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  GRADED = 'graded',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

@Entity('course_quiz_attempts')
@Index(['quizId'])
@Index(['userId'])
@Index(['status'])
@Index(['userId', 'quizId'])
@Index(['startedAt'])
export class CourseQuizAttempt {
  @PrimaryGeneratedColumn('uuid')
  attemptId: string;

  @Column({ type: 'uuid' })
  quizId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'int', default: 1 })
  attemptNumber: number;

  @Column({
    type: 'enum',
    enum: CourseQuizAttemptStatus,
    default: CourseQuizAttemptStatus.STARTED,
  })
  status: CourseQuizAttemptStatus;

  @Column({ type: 'timestamp' })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  gradedAt: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  score: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  percentage: number;

  @Column({ type: 'boolean', nullable: true })
  passed: boolean;

  @Column({ type: 'int', nullable: true, comment: 'Time spent in minutes' })
  timeSpent: number;

  @Column({ type: 'boolean', default: false })
  isLate: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional attempt metadata

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => CourseQuiz, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quizId' })
  quiz: CourseQuiz;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => CourseQuizQuestionAttempt, (questionAttempt) => questionAttempt.attempt)
  questionAttempts: CourseQuizQuestionAttempt[];

  // Computed properties
  get isExpired(): boolean {
    if (!this.startedAt || !this.quiz?.timeLimit) return false;
    const now = new Date();
    const expiryTime = new Date(this.startedAt.getTime() + this.quiz.timeLimit * 60 * 1000);
    return now > expiryTime;
  }

  get remainingTimeInMinutes(): number {
    if (!this.startedAt || !this.quiz?.timeLimit) return 0;
    const now = new Date();
    const expiryTime = new Date(this.startedAt.getTime() + this.quiz.timeLimit * 60 * 1000);
    const remainingMs = expiryTime.getTime() - now.getTime();
    return Math.max(0, Math.floor(remainingMs / (1000 * 60)));
  }
} 