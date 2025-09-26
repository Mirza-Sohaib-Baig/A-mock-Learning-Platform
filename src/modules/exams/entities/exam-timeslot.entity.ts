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
@Index(['date'])
@Index(['startTime'])
@Index(['status'])
// Removed unique constraint - different exams can have timeslots at same time
export class ExamTimeslot {
  @PrimaryGeneratedColumn('uuid')
  timeslotId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({ type: 'int', default: 1, name: 'maxCapacity' })
  maxCapacity: number;

  @Column({ type: 'int', default: 0, name: 'currentBookings' })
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
    const now = new Date();
    const slotDateTime = new Date(this.date);
    const [startHour, startMinute] = this.startTime.split(':').map(Number);
    slotDateTime.setHours(startHour, startMinute, 0, 0);
    
    return (
      this.status === TimeslotStatus.AVAILABLE &&
      this.currentBookings < this.maxCapacity &&
      slotDateTime > now
    );
  }

  get availableSlots(): number {
    return this.maxCapacity - this.currentBookings;
  }
}
