import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RQResilienceAssessment } from '../../rq-resilience/entities/rq-resilience-assessment.entity';

@Entity('email_access_code')
@Index(['email'])
@Index(['code'])
@Index(['expiresAt'])
@Index(['email', 'isUsed'])
export class EmailAccessCode {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 6 })
  code: string;

  @Column({ type: 'uuid', nullable: true, name: 'assessment_id' })
  assessmentId: string | null;

  @Column({ type: 'boolean', default: false, name: 'is_used' })
  isUsed: boolean;

  @Column({ type: 'timestamp', name: 'expires_at' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'used_at' })
  usedAt: Date | null;

  // Relations
  @ManyToOne(() => RQResilienceAssessment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: RQResilienceAssessment | null;
}




