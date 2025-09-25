import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';

export enum ActivityType {
  COURSE_ACCESS = 'course_access',
  LESSON_COMPLETION = 'lesson_completion',
  QUIZ_ATTEMPT = 'quiz_attempt',
  ASSIGNMENT_SUBMISSION = 'assignment_submission',
  RESOURCE_DOWNLOAD = 'resource_download',
  VIDEO_WATCH = 'video_watch',
  DISCUSSION_POST = 'discussion_post',
  EXAM_ATTEMPT = 'exam_attempt',
}

@Entity('learner_activities')
@Index(['userId'])
@Index(['courseId'])
@Index(['activityType'])
@Index(['activityDate'])
@Index(['userId', 'activityDate'])
export class LearnerActivity {
  @PrimaryGeneratedColumn('uuid')
  activityId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid', nullable: true })
  courseId: string;

  @Column({
    type: 'enum',
    enum: ActivityType,
  })
  activityType: ActivityType;

  @Column({ type: 'varchar', length: 255, nullable: true })
  activityDescription: string;

  @Column({ type: 'int', default: 0 })
  durationMinutes: number; // Duration of activity in minutes

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional activity data (lesson slug, quiz score, etc.)

  @CreateDateColumn()
  activityDate: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Course, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'courseId' })
  course: Course;
}

