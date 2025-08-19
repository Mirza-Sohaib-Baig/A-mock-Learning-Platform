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
import { ExamTimeslot } from './exam-timeslot.entity';
import { Course } from '../../courses/entities/course.entity';

export enum BookingStatus {
  BOOKED = 'booked',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
  NO_SHOW = 'no_show',
}

@Entity('exam_bookings')
@Index(['userId', 'timeslotId'], { unique: true }) // Prevent duplicate bookings
@Index(['userId'])
@Index(['courseId'])
@Index(['examId'])
@Index(['timeslotId'])
@Index(['status'])
@Index(['bookingDate'])
export class ExamBooking {
  @PrimaryGeneratedColumn('uuid')
  bookingId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  courseId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'uuid' })
  timeslotId: string;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.BOOKED,
  })
  status: BookingStatus;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  bookingDate: Date;

  @Column({ type: 'jsonb', nullable: true })
  bookingDetails: Record<string, any> | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId', referencedColumnName: 'userId' })
  user: User;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId', referencedColumnName: 'courseId' })
  course: Course;

  @ManyToOne(() => Exam, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId', referencedColumnName: 'examId' })
  exam: Exam;

  @ManyToOne(() => ExamTimeslot, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'timeslotId', referencedColumnName: 'timeslotId' })
  timeslot: ExamTimeslot;
}


