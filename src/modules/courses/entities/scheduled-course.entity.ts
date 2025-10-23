import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Course } from './course.entity';
import { User } from '../../users/entities/user.entity';
import { CourseSession } from './course-session.entity';

export enum RecurrenceType {
  WEEKLY = 'weekly',
  BI_WEEKLY = 'bi-weekly',
  CUSTOM = 'custom',
}

export enum DayOfWeek {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday',
}

@Entity('scheduled_courses')
@Index(['courseId'])
@Index(['instructorId'])
@Index(['startDate'])
@Index(['endDate'])
export class ScheduledCourse {
  @PrimaryGeneratedColumn('uuid')
  scheduledCourseId: string;

  @Column({ type: 'uuid', nullable: true })
  courseId: string | null;

  @Column({ type: 'varchar', length: 255 })
  courseName: string;

  @Column({ type: 'uuid' })
  instructorId: string;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date' })
  endDate: Date;

  @Column({
    type: 'enum',
    enum: RecurrenceType,
    default: RecurrenceType.WEEKLY,
  })
  recurrence: RecurrenceType;

  @Column({ type: 'jsonb', nullable: true })
  customRecurrenceConfig: any; // For custom recurrence patterns

  @Column({ type: 'jsonb' })
  daySchedules: {
    [key in DayOfWeek]?: {
      startTime: string; // Format: "HH:MM"
      endTime: string; // Format: "HH:MM"
    };
  };

  @Column({ type: 'timestamp', nullable: true })
  registrationStartDate: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  registrationEndDate: Date | null;

  @Column({ type: 'int', nullable: true })
  totalCourseDurationWeeks: number | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  @OneToMany(() => CourseSession, (session) => session.scheduledCourse)
  sessions: CourseSession[];
}
