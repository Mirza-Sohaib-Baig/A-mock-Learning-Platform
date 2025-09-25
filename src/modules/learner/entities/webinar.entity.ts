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
import { WebinarRegistration } from './webinar-registration.entity';

export enum WebinarStatus {
  SCHEDULED = 'scheduled',
  LIVE = 'live',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('webinars')
@Index(['scheduledDate'])
@Index(['status'])
@Index(['instructorId'])
export class Webinar {
  @PrimaryGeneratedColumn('uuid')
  webinarId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'timestamp' })
  scheduledDate: Date;

  @Column({ type: 'int' })
  duration: number; // Duration in minutes

  @Column({ type: 'uuid' })
  instructorId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  meetingLink: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  meetingId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  passcode: string;

  @Column({ type: 'int', default: 100 })
  maxCapacity: number;

  @Column({ type: 'int', default: 0 })
  currentRegistrations: number;

  @Column({
    type: 'enum',
    enum: WebinarStatus,
    default: WebinarStatus.SCHEDULED,
  })
  status: WebinarStatus;

  @Column({ type: 'text', nullable: true })
  imageUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional webinar data

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  @OneToMany(() => WebinarRegistration, (registration) => registration.webinar)
  registrations: WebinarRegistration[];

  // Computed properties
  get isUpcoming(): boolean {
    return (
      this.scheduledDate > new Date() && this.status === WebinarStatus.SCHEDULED
    );
  }

  get availableSlots(): number {
    return this.maxCapacity - this.currentRegistrations;
  }

  get isRegistrationOpen(): boolean {
    return this.status === WebinarStatus.SCHEDULED && this.availableSlots > 0;
  }
}

