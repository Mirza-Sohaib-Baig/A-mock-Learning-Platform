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
import { Course } from './course.entity';

export enum EnrollmentStatus {
  ENROLLED = 'enrolled',
  DROPPED = 'dropped',
  COMPLETED = 'completed',
  SUSPENDED = 'suspended',
}

@Entity('course_enrollments')
@Index(['courseId'])
@Index(['userId'])
@Index(['enrollmentStatus'])
@Index(['enrollmentDate'])
@Unique(['courseId', 'userId'])
export class CourseEnrollment {
  @PrimaryGeneratedColumn('uuid', { name: 'enrollment_id' })
  enrollmentId: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    name: 'enrollment_status',
    default: EnrollmentStatus.ENROLLED,
  })
  enrollmentStatus: EnrollmentStatus;

  @Column({ type: 'timestamp', name: 'enrollment_date', default: () => 'now()' })
  enrollmentDate: Date;

  @Column({ type: 'timestamp', name: 'completion_date', nullable: true })
  completionDate: Date | null;

  @Column({ type: 'int', name: 'progress_percentage', default: 0 })
  progressPercentage: number;

  @Column({ type: 'jsonb', name: 'metadata', nullable: true })
  metadata?: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
