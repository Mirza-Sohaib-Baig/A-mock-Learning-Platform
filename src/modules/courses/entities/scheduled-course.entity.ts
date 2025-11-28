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
  @PrimaryGeneratedColumn('uuid', { name: 'scheduled_course_id' })
  scheduledCourseId: string;

  @Column({ type: 'uuid', nullable: true, name: 'course_id' })
  courseId: string | null;

  @Column({ type: 'varchar', length: 255, name: 'course_name' })
  courseName: string;

  @Column({ type: 'uuid', name: 'instructor_id' })
  instructorId: string;

  @Column({ type: 'date', name: 'start_date' })
  startDate: Date;

  @Column({ type: 'date', name: 'end_date' })
  endDate: Date;

  @Column({
    type: 'enum',
    enum: RecurrenceType,
    default: RecurrenceType.WEEKLY,
  })
  recurrence: RecurrenceType;

  @Column({ type: 'jsonb', nullable: true, name: 'custom_recurrence_config' })
  customRecurrenceConfig: any; // For custom recurrence patterns

  @Column({ type: 'jsonb', name: 'day_schedules' })
  daySchedules: {
    [key in DayOfWeek]?: {
      startTime: string; // Format: "HH:MM"
      endTime: string; // Format: "HH:MM"
    };
  };

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'registration_start_date',
  })
  registrationStartDate: Date | null;

  @Column({ type: 'timestamp', nullable: true, name: 'registration_end_date' })
  registrationEndDate: Date | null;

  @Column({ type: 'int', nullable: true, name: 'total_course_duration_weeks' })
  totalCourseDurationWeeks: number | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructor_id' })
  instructor: User;

  @OneToMany(() => CourseSession, (session) => session.scheduledCourse)
  sessions: CourseSession[];
}
