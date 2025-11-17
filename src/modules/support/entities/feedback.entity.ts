import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('feedback')
@Index(['userId'])
@Index(['rating'])
@Index(['createdAt'])
export class Feedback {
  @PrimaryGeneratedColumn('uuid', { name: 'feedback_id' })
  feedbackId: string;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'int', name: 'rating' })
  rating: number; // 1-5, validated in DTO

  @Column({ type: 'text', name: 'feedback_text' })
  feedbackText: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}

