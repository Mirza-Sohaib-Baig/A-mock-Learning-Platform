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
import { Resource } from '../../../resources/entities/resource.entity';

export enum InteractionType {
  FAVORITE = 'favorite',
  LIKE = 'like',
  DISLIKE = 'dislike',
}

@Entity('user_resource_interactions')
@Index(['userId'])
@Index(['resourceId'])
@Index(['interactionType'])
@Unique(['userId', 'resourceId', 'interactionType'])
export class UserResourceInteraction {
  @PrimaryGeneratedColumn('uuid', { name: 'interaction_id' })
  interactionId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'uuid', name: 'resource_id' })
  resourceId: string;

  @Column({
    type: 'enum',
    enum: InteractionType,
    name: 'interaction_type',
  })
  interactionType: InteractionType;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Resource)
  @JoinColumn({ name: 'resource_id' })
  resource: Resource;
} 