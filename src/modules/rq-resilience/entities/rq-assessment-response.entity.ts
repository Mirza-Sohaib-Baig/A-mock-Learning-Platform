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
import { RQResilienceAssessment } from './rq-resilience-assessment.entity';
import { User } from '../../users/entities/user.entity';
import { RQAssessmentAnswer } from './rq-assessment-answer.entity';
import { RQResponseStatus } from '../enums/response-status.enum';

@Entity('rq_assessment_response')
@Index(['assessmentId'])
@Index(['userId'])
@Index(['status'])
export class RQAssessmentResponse {
  @PrimaryGeneratedColumn('uuid')
  responseId: string;

  @Column({ type: 'uuid' })
  assessmentId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt: Date;

  @Column({
    type: 'varchar',
    length: 50,
    default: RQResponseStatus.IN_PROGRESS,
  })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQResilienceAssessment, (assessment) => assessment.responses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'assessmentId' })
  assessment: RQResilienceAssessment;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId', referencedColumnName: 'userId' })
  user: User;

  @OneToMany(() => RQAssessmentAnswer, (answer) => answer.response, {
    cascade: true,
  })
  answers: RQAssessmentAnswer[];
}

