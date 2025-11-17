import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum IdeaImportanceLevel {
  NOT_IMPORTANT = 'not_important',
  SOMEWHAT_IMPORTANT = 'somewhat_important',
  IMPORTANT = 'important',
  CRITICAL = 'critical',
}

export enum IdeaStatus {
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  IMPLEMENTED = 'implemented',
}

@Entity('new_ideas')
@Index(['userId'])
@Index(['importanceLevel'])
@Index(['status'])
@Index(['createdAt'])
export class NewIdea {
  @PrimaryGeneratedColumn('uuid', { name: 'idea_id' })
  ideaId: string;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email?: string | null;

  @Column({ type: 'text', name: 'what_to_do' })
  whatToDo: string;

  @Column({ type: 'text', name: 'how_it_helps' })
  howItHelps: string;

  @Column({
    type: 'enum',
    enum: IdeaImportanceLevel,
    name: 'importance_level',
  })
  importanceLevel: IdeaImportanceLevel;

  @Column({
    type: 'enum',
    enum: IdeaStatus,
    default: IdeaStatus.SUBMITTED,
    name: 'status',
  })
  status: IdeaStatus;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}

