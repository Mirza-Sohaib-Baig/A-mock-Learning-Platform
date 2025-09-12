import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from './course.entity';
import { CommentReply } from './comment-reply.entity';
import { CommentLike } from './comment-like.entity';

@Entity('course_comments')
@Index(['courseId'])
@Index(['userId'])
@Index(['createdAt'])
@Index(['isActive'])
export class CourseComment {
  @PrimaryGeneratedColumn('uuid', { name: 'comment_id' })
  commentId: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'text', name: 'content' })
  content: string;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', name: 'is_edited', default: false })
  isEdited: boolean;

  @Column({ type: 'timestamp', name: 'edited_at', nullable: true })
  editedAt: Date | null;

  @Column({ type: 'int', name: 'likes_count', default: 0 })
  likesCount: number;

  @Column({ type: 'int', name: 'dislikes_count', default: 0 })
  dislikesCount: number;

  @Column({ type: 'int', name: 'replies_count', default: 0 })
  repliesCount: number;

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

  @OneToMany(() => CommentReply, (reply) => reply.comment, {
    cascade: ['soft-remove'],
  })
  replies: CommentReply[];

  @OneToMany(() => CommentLike, (like) => like.comment, {
    cascade: ['soft-remove'],
  })
  likes: CommentLike[];

  // Virtual properties for API responses
  isLikedByCurrentUser?: boolean;
  isDislikedByCurrentUser?: boolean;
  userInfo?: {
    firstName: string;
    lastName: string;
    imageUrl: string | null;
  };
}
