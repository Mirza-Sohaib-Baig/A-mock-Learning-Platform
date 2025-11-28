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
  @PrimaryGeneratedColumn('uuid', { name: 'response_id' })
  responseId: string;

  @Column({ type: 'uuid', name: 'assessment_id' })
  assessmentId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'started_at',
  })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'submitted_at' })
  submittedAt: Date;

  @Column({
    type: 'varchar',
    length: 50,
    default: RQResponseStatus.IN_PROGRESS,
  })
  status: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'career_stage' })
  careerStage: string | null;

  @Column({ type: 'jsonb', nullable: true, name: 'domain_scores' })
  domainScores: Record<
    string,
    {
      rawScore: number;
      percentage: number;
      classification: 'Low' | 'Developing' | 'Strong';
      definition: string;
      your_result?: string;
      how_others_may_see_you?: string;
      quick_tip?: string;
    }
  > | null;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'overall_resilience_index',
  })
  overallResilienceIndex: number | null;

  @Column({ type: 'int', default: 0, name: 'current_question_index' })
  currentQuestionIndex: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(
    () => RQResilienceAssessment,
    (assessment) => assessment.responses,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'assessment_id' })
  assessment: RQResilienceAssessment;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id', referencedColumnName: 'userId' })
  user: User;

  @OneToMany(() => RQAssessmentAnswer, (answer) => answer.response, {
    cascade: true,
  })
  answers: RQAssessmentAnswer[];
}
