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
import { User } from '../../../users/entities/user.entity';
import { Course } from '../../../courses/entities/course.entity';

export enum CourseInteractionType {
  FAVORITE = 'favorite',
  LIKE = 'like',
  DISLIKE = 'dislike',
  ENROLL = 'enroll',
  COMPLETE = 'complete',
  RATE = 'rate',
}

@Entity('user_course_interactions')
@Index(['userId'])
@Index(['courseId'])
@Index(['interactionType'])
@Unique(['userId', 'courseId', 'interactionType'])
export class UserCourseInteraction {
  @PrimaryGeneratedColumn('uuid', { name: 'interaction_id' })
  interactionId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({
    type: 'enum',
    enum: CourseInteractionType,
    name: 'interaction_type',
  })
  interactionType: CourseInteractionType;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'jsonb', nullable: true, name: 'metadata' })
  metadata?: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Course)
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
