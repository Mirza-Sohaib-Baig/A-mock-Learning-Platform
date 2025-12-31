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
import { Exam } from './exam.entity';

export enum ExamInstanceStatus {
  STARTED = 'started',
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  GRADED = 'graded',
  CANCELLED = 'cancelled',
}

@Entity('exam_instances')
@Index(['examId'])
@Index(['userId'])
@Index(['status'])
@Index(['userId', 'examId'])
export class ExamInstance {
  @PrimaryGeneratedColumn('uuid')
  instanceId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'int', default: 1 })
  attemptNumber: number;

  @Column({
    type: 'enum',
    enum: ExamInstanceStatus,
    default: ExamInstanceStatus.STARTED,
  })
  status: ExamInstanceStatus;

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

  @Column({ type: 'jsonb', nullable: true })
  answers: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  grading: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  feedback: string | null;

  @Column({ type: 'int', nullable: true, comment: 'Time spent in minutes' })
  timeSpent: number;

  @Column({ type: 'boolean', default: false })
  isLate: boolean;

  @Column({ type: 'int', nullable: true })
  currentQuestionIndex: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId', referencedColumnName: 'userId' })
  user: User;

  @ManyToOne(() => Exam, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId' })
  exam: Exam;

  // Computed properties
  get isExpired(): boolean {
    if (!this.startedAt || !this.exam?.duration) return false;
    const now = new Date();
    const expiryTime = new Date(
      this.startedAt.getTime() + this.exam.duration * 60 * 1000,
    );
    return now > expiryTime;
  }

  get remainingTimeInMinutes(): number {
    if (!this.startedAt || !this.exam?.duration) return 0;
    const now = new Date();
    const expiryTime = new Date(
      this.startedAt.getTime() + this.exam.duration * 60 * 1000,
    );
    const remainingMs = expiryTime.getTime() - now.getTime();
    return Math.max(0, Math.floor(remainingMs / (1000 * 60)));
  }
}
