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
import { Webinar } from './webinar.entity';

export enum RegistrationStatus {
  REGISTERED = 'registered',
  ATTENDED = 'attended',
  CANCELLED = 'cancelled',
  NO_SHOW = 'no_show',
}

@Entity('webinar_registrations')
@Index(['webinarId'])
@Index(['userId'])
@Index(['registrationStatus'])
@Unique(['webinarId', 'userId'])
export class WebinarRegistration {
  @PrimaryGeneratedColumn('uuid')
  registrationId: string;

  @Column({ type: 'uuid' })
  webinarId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({
    type: 'enum',
    enum: RegistrationStatus,
    default: RegistrationStatus.REGISTERED,
  })
  registrationStatus: RegistrationStatus;

  @Column({ type: 'timestamp', nullable: true })
  attendedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional registration data

  @CreateDateColumn()
  registeredAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Webinar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'webinarId' })
  webinar: Webinar;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

