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
import { CourseComment } from './course-comment.entity';
import { CommentLike } from './comment-like.entity';

@Entity('comment_replies')
@Index(['commentId'])
@Index(['userId'])
@Index(['parentReplyId'])
@Index(['createdAt'])
@Index(['isActive'])
export class CommentReply {
  @PrimaryGeneratedColumn('uuid', { name: 'reply_id' })
  replyId: string;

  @Column({ type: 'uuid', name: 'comment_id' })
  commentId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'uuid', name: 'parent_reply_id', nullable: true })
  parentReplyId: string | null;

  @Column({ type: 'uuid', name: 'reply_to_user_id', nullable: true })
  replyToUserId: string | null;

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

  @Column({ type: 'int', name: 'nested_replies_count', default: 0 })
  nestedRepliesCount: number;

  @Column({ type: 'jsonb', name: 'metadata', nullable: true })
  metadata?: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => CourseComment, (comment) => comment.replies, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'comment_id' })
  comment: CourseComment;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reply_to_user_id' })
  replyToUser: User;

  @ManyToOne(() => CommentReply, (reply) => reply.nestedReplies, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parent_reply_id' })
  parentReply: CommentReply;

  @OneToMany(() => CommentReply, (reply) => reply.parentReply, {
    cascade: ['soft-remove'],
  })
  nestedReplies: CommentReply[];

  @OneToMany(() => CommentLike, (like) => like.reply, {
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
  replyToUserInfo?: {
    firstName: string;
    lastName: string;
  };
}
