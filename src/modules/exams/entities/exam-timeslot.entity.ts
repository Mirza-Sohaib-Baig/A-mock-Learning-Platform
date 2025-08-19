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
import { Exam } from './exam.entity';

export enum TimeslotStatus {
  AVAILABLE = 'available',
  BOOKED = 'booked',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

@Entity('exam_timeslots')
@Index(['examId'])
@Index(['startTime'])
@Index(['status'])
@Index(['examId', 'startTime'], { unique: true })
export class ExamTimeslot {
  @PrimaryGeneratedColumn('uuid')
  timeslotId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'timestamp' })
  startTime: Date;

  @Column({ type: 'timestamp' })
  endTime: Date;

  @Column({ type: 'int', default: 1 })
  maxCapacity: number;

  @Column({ type: 'int', default: 0 })
  currentBookings: number;

  @Column({
    type: 'enum',
    enum: TimeslotStatus,
    default: TimeslotStatus.AVAILABLE,
  })
  status: TimeslotStatus;



  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Exam, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId' })
  exam: Exam;

  // Computed properties
  get isAvailable(): boolean {
    return (
      this.status === TimeslotStatus.AVAILABLE &&
      this.currentBookings < this.maxCapacity &&
      this.startTime > new Date()
    );
  }

  get availableSlots(): number {
    return this.maxCapacity - this.currentBookings;
  }
}
