import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { CourseComment } from './course-comment.entity';
import { CommentReply } from './comment-reply.entity';

export enum LikeableType {
  COMMENT = 'comment',
  REPLY = 'reply',
}

export enum ReactionType {
  LIKE = 'like',
  DISLIKE = 'dislike',
}

@Entity('comment_reactions')
@Index(['userId'])
@Index(['likeableType'])
@Index(['reactionType'])
@Index(['commentId'])
@Index(['replyId'])
@Index(['createdAt'])
// Ensure a user can only have one reaction per comment/reply
@Unique('UQ_user_comment_reaction', ['userId', 'commentId'])
@Unique('UQ_user_reply_reaction', ['userId', 'replyId'])
export class CommentLike {
  @PrimaryGeneratedColumn('uuid', { name: 'reaction_id' })
  reactionId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({
    type: 'enum',
    enum: LikeableType,
    name: 'likeable_type',
  })
  likeableType: LikeableType;

  @Column({
    type: 'enum',
    enum: ReactionType,
    name: 'reaction_type',
  })
  reactionType: ReactionType;

  @Column({ type: 'uuid', name: 'comment_id', nullable: true })
  commentId: string | null;

  @Column({ type: 'uuid', name: 'reply_id', nullable: true })
  replyId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => CourseComment, (comment) => comment.likes, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'comment_id' })
  comment: CourseComment;

  @ManyToOne(() => CommentReply, (reply) => reply.likes, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'reply_id' })
  reply: CommentReply;
}
