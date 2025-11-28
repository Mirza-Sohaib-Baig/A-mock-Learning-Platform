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
  @PrimaryGeneratedColumn('uuid', { name: 'session_id' })
  sessionId: string;

  @Column({ type: 'uuid', name: 'scheduled_course_id' })
  scheduledCourseId: string;

  @Column({ type: 'date', name: 'session_date' })
  sessionDate: Date;

  @Column({ type: 'time', name: 'start_time' })
  startTime: string; // Format: "HH:MM"

  @Column({ type: 'time', name: 'end_time' })
  endTime: string; // Format: "HH:MM"

  @Column({ type: 'uuid', name: 'instructor_id' })
  instructorId: string;

  @Column({
    type: 'enum',
    enum: SessionStatus,
    default: SessionStatus.SCHEDULED,
  })
  status: SessionStatus;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'meeting_link',
  })
  meetingLink: string;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'meeting_id' })
  meetingId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  passcode: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional session data

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => ScheduledCourse, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scheduled_course_id' })
  scheduledCourse: ScheduledCourse;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructor_id' })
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
