import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ScheduledCourse } from './scheduled-course.entity';
import { User } from '../../users/entities/user.entity';

export enum SessionStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('course_sessions')
@Index(['scheduledCourseId'])
@Index(['sessionDate'])
@Index(['status'])
@Index(['instructorId'])
export class CourseSession {
  @PrimaryGeneratedColumn('uuid')
  sessionId: string;

  @Column({ type: 'uuid' })
  scheduledCourseId: string;

  @Column({ type: 'date' })
  sessionDate: Date;

  @Column({ type: 'time' })
  startTime: string; // Format: "HH:MM"

  @Column({ type: 'time' })
  endTime: string; // Format: "HH:MM"

  @Column({ type: 'uuid' })
  instructorId: string;

  @Column({
    type: 'enum',
    enum: SessionStatus,
    default: SessionStatus.SCHEDULED,
  })
  status: SessionStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  meetingLink: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  meetingId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  passcode: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional session data

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => ScheduledCourse, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scheduledCourseId' })
  scheduledCourse: ScheduledCourse;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  // Computed properties
  get isUpcoming(): boolean {
    const now = new Date();
    const sessionDateTime = new Date(`${this.sessionDate}T${this.startTime}`);
    return sessionDateTime > now && this.status === SessionStatus.SCHEDULED;
  }

  get isCompleted(): boolean {
    return this.status === SessionStatus.COMPLETED;
  }

  get isCancelled(): boolean {
    return this.status === SessionStatus.CANCELLED;
  }
}
