import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from '../../../courses/entities/course.entity';
import { User } from '../../../users/entities/user.entity';

@Index('course_progress_user_id_course_id_key', ['userId', 'courseId'], {
  unique: true,
})
@Entity('course_progress', { schema: 'public' })
export class CourseProgress {
  @PrimaryGeneratedColumn('uuid', { name: 'progress_id' })
  progressId: string;

  @Column('uuid', { name: 'user_id', nullable: true })
  userId: string | null;

  @Column('uuid', { name: 'course_id', nullable: true })
  courseId: string | null;

  @Column('jsonb', { name: 'progress_details', nullable: true })
  progressDetails: Record<string, any> | null;

  @Column('timestamp without time zone', {
    name: 'last_accessed',
    nullable: true,
  })
  lastAccessed: Date | null;

  @ManyToOne(() => Course)
  @JoinColumn([{ name: 'course_id', referencedColumnName: 'courseId' }])
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'userId' }])
  user: User;
}
